import { Request, Response, NextFunction } from 'express';
import { LockMode } from '@mikro-orm/core';
import { Turno } from './turno.entidad.js';
import { resolverDoctorDelUsuario } from '../doctor/doctor.controlador.js';
import { Usuario } from '../usuarios/usuario.entidad.js';
import { MotivoCancelacion } from '../motivoCancelacion/motivoCancelacion.entidad.js';
import { orm } from '../../shared/db/orm.js';
import { limpiarInput, validarCamposRequeridos, parsearIdNumerico } from '../../shared/http/validacion.js';
import { BadRequestError, ForbiddenError, ConflictError } from '../../shared/http/errores.js';
import { marcarNoAsistidosVencidos, MINUTOS_CORTESIA_ASISTENCIA } from './inasistenciaTurno.servicio.js';
import { encolarNotificacion } from './notificacionTurno.servicio.js';

import { bloquearDoctor } from '../agenda/agenda.servicio.js';
import { serializarDoctorPublico } from './serializarDoctorPublico.js';
import { validarFechaTurno } from './validarFechaTurno.js';
import { reservarTurno } from './reserva/reservarTurno.js';
const em = orm.em;

const CAMPOS_CREACION = ['doctorId', 'fechaHoraTurno', 'obraSocialId', 'especialidadId', 'primeraConsulta'];
const CAMPOS_REQUERIDOS_CREACION = ['doctorId', 'fechaHoraTurno', 'especialidadId'];

const CAMPOS_CANCELACION = ['motivoCancelacion', 'motivoCancelacionPreestablecidoId'];

function sanitizeTurnoInput(req: Request, res: Response, next: NextFunction) {
  req.body.sanitizedInput = limpiarInput(req.body, CAMPOS_CREACION);
  next();
}

function validarTurnoCreacion(req: Request, res: Response, next: NextFunction) {
  validarCamposRequeridos(req.body.sanitizedInput, CAMPOS_REQUERIDOS_CREACION);
  next();
}

function sanitizeCancelacionInput(req: Request, res: Response, next: NextFunction) {
  req.body = { sanitizedInput: limpiarInput(req.body ?? {}, CAMPOS_CANCELACION) };
  next();
}

function rangoDelDia(fecha: string): { inicio: Date; fin: Date } {
  return {
    inicio: new Date(`${fecha}T00:00:00-03:00`),
    fin: new Date(`${fecha}T23:59:59.999-03:00`),
  };
}

// datos publicos del paciente, para que el doctor sepa con quien atiende
function pacientePublico(usuario: Usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    email: usuario.email,
    dni: usuario.dni ?? null,
    telefonoCelular: usuario.telefonoCelular ?? null,
  };
}

// armamos a mano la respuesta del turno, nunca mandamos la entidad completa a res.json porque
// si usuario/doctor.usuario quedaron hidratados se serializa hasta el hash de la contraseña
function serializarTurno(turno: Turno) {
  return {
    id: turno.id,
    usuarioId: typeof turno.usuario === 'object' ? turno.usuario.id : turno.usuario,
    doctor: serializarDoctorPublico(turno.doctor),
    especialidad: turno.especialidad ?? null,
    obraSocial: turno.obraSocial ? { id: turno.obraSocial.id, nombre: turno.obraSocial.nombre } : null,
    fechaHoraEmision: turno.fechaHoraEmision,
    fechaHoraTurno: turno.fechaHoraTurno,
    duracionTurnoMinutos: turno.duracionTurnoMinutos ?? null,
    estado: turno.estado,
    primeraConsulta: turno.primeraConsulta ?? null,
    fechaHoraCancelacion: turno.fechaHoraCancelacion ?? null,
    motivoCancelacion: turno.motivoCancelacion ?? null,
    motivoCancelacionPreestablecido: turno.motivoCancelacionPreestablecido
      ? { id: turno.motivoCancelacionPreestablecido.id, descripcion: turno.motivoCancelacionPreestablecido.descripcion }
      : null,
  };
}

// igual que serializarTurno pero suma el paciente, la usa el doctor para ver con quien atiende
function serializarTurnoParaDoctor(turno: Turno) {
  return {
    ...serializarTurno(turno),
    paciente: pacientePublico(turno.usuario),
  };
}

// POST /api/turnos, el usuario logueado reserva un turno con un doctor en un horario puntual
function leerDatosReserva(input: Record<string, unknown>) {
  const matricula = parsearIdNumerico(String(input.doctorId));
  const especialidadId = parsearIdNumerico(String(input.especialidadId));
  const fechaHoraTurno = new Date(input.fechaHoraTurno as string);

  if (Number.isNaN(fechaHoraTurno.getTime())) {
    throw new BadRequestError('fechaHoraTurno inválida');
  }

  if (typeof input.primeraConsulta !== 'boolean') {
    throw new BadRequestError('Indicá si es tu primera consulta con este profesional');
  }
  return { matricula, especialidadId, fechaHoraTurno, obraSocialId: input.obraSocialId, primeraConsulta: input.primeraConsulta };
}

async function crearReserva(req: Request, res: Response) {
  const datosReserva = leerDatosReserva(req.body.sanitizedInput);
  const turno = await reservarTurno({ ...datosReserva, pacienteId: req.usuario!.id });

  res.status(201).json({
    message: 'turno reservado',
    data: serializarTurno(turno),
  });
}

function aplicarRango(req: Request, filtro: Record<string, unknown>) {
  if (req.query.desde || req.query.hasta) {
    const desde = new Date(String(req.query.desde));
    const hasta = new Date(String(req.query.hasta));
    const milisegundosPorDia = 86_400_000;
    const duracionRango = hasta.getTime() - desde.getTime();
    if (!Number.isFinite(duracionRango) || duracionRango <= 0 || duracionRango > 100 * milisegundosPorDia) {
      throw new BadRequestError('Rango inválido (máximo 100 días)');
    }

    filtro.fechaHoraTurno = { $gte: new Date(desde.getTime() - milisegundosPorDia), $lt: hasta };
  }
}

// GET /api/turnos/mios?fecha=&especialidadId=&doctorId=, historico del usuario logueado
async function misTurnos(req: Request, res: Response) {
  await marcarNoAsistidosVencidos();

  const filtro: Record<string, unknown> = { usuario: req.usuario!.id };
  aplicarRango(req, filtro);

  if (req.query.fecha) {
    const fecha = validarFechaTurno(req.query.fecha);
    const { inicio, fin } = rangoDelDia(fecha);
    filtro.fechaHoraTurno = { $gte: inicio, $lte: fin };
  }
  if (req.query.doctorId) {
    filtro.doctor = parsearIdNumerico(req.query.doctorId as string);
  }
  if (req.query.especialidadId) {
    filtro.especialidadId = parsearIdNumerico(req.query.especialidadId as string);
  }

  const turnos = await em.find(Turno, filtro, {
    populate: ['doctor', 'doctor.usuario', 'doctor.especialidades', 'obraSocial', 'motivoCancelacionPreestablecido'],
    orderBy: { fechaHoraTurno: 'desc' },
  });

  res.status(200).json({ message: 'mis turnos', data: turnos.map(serializarTurno) });
}

// GET /api/turnos/atiendo?estado=, el doctor logueado ve los turnos que tiene que atender
async function turnosQueAtiendo(req: Request, res: Response) {
  await marcarNoAsistidosVencidos();

  const doctor = await resolverDoctorDelUsuario(req.usuario!.id);
  const filtro: Record<string, unknown> = { doctor: doctor.matricula };
  aplicarRango(req, filtro);
  if (req.query.estado) {
    filtro.estado = req.query.estado;
  }

  const turnos = await em.find(Turno, filtro, {
    populate: ['doctor', 'doctor.usuario', 'doctor.especialidades', 'usuario', 'obraSocial', 'motivoCancelacionPreestablecido'],
    orderBy: { fechaHoraTurno: 'asc' },
  });

  res.status(200).json({ message: 'turnos que atendés', data: turnos.map(serializarTurnoParaDoctor) });
}

async function findOne(req: Request, res: Response) {
  const id = parsearIdNumerico(req.params.id);
  await marcarNoAsistidosVencidos();
  // no populateamos "usuario", con la referencia (el id) alcanza para validar el dueño
  // y asi no se serializa el usuario completo con la contraseña hasheada y todo
  const turno = await em.findOneOrFail(Turno, { id }, { populate: ['doctor', 'doctor.usuario', 'doctor.especialidades', 'obraSocial', 'motivoCancelacionPreestablecido'] });

  const esDuenio = turno.usuario.id === req.usuario?.id;
  const esDoctorDelTurno =
    req.usuario?.rol === 'doctor' && (await resolverDoctorDelUsuario(req.usuario.id)).matricula === turno.doctor.matricula;
  if (req.usuario?.rol !== 'admin' && !esDuenio && !esDoctorDelTurno) {
    throw new ForbiddenError('No podés ver un turno que no es tuyo');
  }

  const data = esDoctorDelTurno
    ? serializarTurnoParaDoctor(await em.populate(turno, ['usuario']))
    : serializarTurno(turno);
  res.status(200).json({ message: 'turno encontrado', data });
}

// PATCH /api/turnos/:id/cancelar requiere exactamente un motivo.
async function cancelar(req: Request, res: Response) {
  const id = parsearIdNumerico(req.params.id);
  // El usuario se carga para preparar el correo; la respuesta sigue usando serializarTurno.
  const data = await orm.em.fork().transactional(async tx => {
    const referencia = await tx.findOneOrFail(Turno, { id });
    await bloquearDoctor(tx, referencia.doctor.matricula);
    const turno = await tx.findOneOrFail(Turno, { id }, {
      lockMode: LockMode.PESSIMISTIC_WRITE,
      refresh: true,
      populate: ['usuario', 'doctor', 'doctor.usuario', 'doctor.especialidades', 'obraSocial', 'motivoCancelacionPreestablecido'],
    });

    const esProfesional = req.usuario?.rol === 'doctor' && turno.doctor.usuario.id === req.usuario.id;
    if (req.usuario?.rol !== 'admin' && turno.usuario.id !== req.usuario?.id && !esProfesional) {
      throw new ForbiddenError('No podés cancelar un turno que no es tuyo');
    }
    if (turno.estado === 'cancelado') {
      throw new ConflictError('El turno ya está cancelado');
    }
    if (turno.estado !== 'pendiente') {
      throw new ConflictError('Solo se puede cancelar un turno pendiente');
    }

    if (!esProfesional && turno.fechaHoraTurno <= new Date()) throw new ConflictError('No se puede cancelar un turno pasado');
    const { motivoCancelacion, motivoCancelacionPreestablecidoId } = req.body.sanitizedInput as {
      motivoCancelacion?: unknown;
      motivoCancelacionPreestablecidoId?: unknown;
    };

    const tieneTexto = motivoCancelacion !== undefined;
    const tieneId = motivoCancelacionPreestablecidoId !== undefined;
    if (tieneTexto === tieneId) {
      throw new BadRequestError('Elegí un motivo de la lista o escribí un motivo personalizado');
    }

    if (tieneTexto) {
      const texto = typeof motivoCancelacion === 'string' ? motivoCancelacion.trim() : '';
      if (!texto || texto.length > 255) {
        throw new BadRequestError('El motivo personalizado debe tener entre 1 y 255 caracteres');
      }
      turno.motivoCancelacion = texto;
      turno.motivoCancelacionPreestablecido = undefined;
    } else {
      const idMotivo = typeof motivoCancelacionPreestablecidoId === 'string' && /^\d+$/.test(motivoCancelacionPreestablecidoId)
        ? Number(motivoCancelacionPreestablecidoId)
        : motivoCancelacionPreestablecidoId;
      if (typeof idMotivo !== 'number' || !Number.isSafeInteger(idMotivo) || idMotivo <= 0) {
        throw new BadRequestError('El motivo de cancelación seleccionado no es válido');
      }
      turno.motivoCancelacionPreestablecido = await tx.findOneOrFail(MotivoCancelacion, { id: idMotivo });
      turno.motivoCancelacion = undefined;
    }

    turno.estado = 'cancelado';
    turno.fechaHoraCancelacion = new Date();

    encolarNotificacion(tx, turno, 'cancelado');
    if (req.usuario?.id === turno.usuario.id) encolarNotificacion(tx, turno, 'cancelado_doctor');

    await tx.flush();
    return serializarTurno(turno);
  });
  res.status(200).json({ data });
}

async function verificarDoctorDelTurno(req: Request, turno: Turno): Promise<void> {
  const doctor = await resolverDoctorDelUsuario(req.usuario!.id);
  if (doctor.matricula !== turno.doctor.matricula) {
    throw new ForbiddenError('No podés modificar un turno que no atendés vos');
  }
}

// PATCH /api/turnos/:id/asistio, el doctor confirma que el paciente se presento
async function marcarAsistido(req: Request, res: Response) {
  const id = parsearIdNumerico(req.params.id);
  const data = await orm.em.fork().transactional(async tx => {
    const referencia = await tx.findOneOrFail(Turno, { id });
    await bloquearDoctor(tx, referencia.doctor.matricula);
    const turno = await tx.findOneOrFail(Turno, { id }, {
      lockMode: LockMode.PESSIMISTIC_WRITE,
      refresh: true,
      populate: ['doctor', 'doctor.usuario', 'doctor.especialidades', 'usuario'],
    });
    await verificarDoctorDelTurno(req, turno);

    if (turno.estado !== 'pendiente') {
      throw new ConflictError('Solo se puede marcar como asistido un turno pendiente');
    }

    const ahora = new Date();
    const limiteAsistencia = new Date(
      turno.fechaHoraTurno.getTime() + MINUTOS_CORTESIA_ASISTENCIA * 60 * 1000
    );
    if (ahora < turno.fechaHoraTurno || ahora > limiteAsistencia) {
      throw new ConflictError(
        'Solo se puede marcar asistencia desde el horario del turno y durante los 15 minutos posteriores'
      );
    }

    turno.estado = 'asistido';
    await tx.flush();
    return serializarTurnoParaDoctor(turno);
  });
  res.status(200).json({ data });
}

export {
  sanitizeTurnoInput,
  validarTurnoCreacion,
  sanitizeCancelacionInput,
  crearReserva,
  misTurnos,
  turnosQueAtiendo,
  findOne,
  cancelar,
  marcarAsistido,
  marcarNoAsistidosVencidos,
};
