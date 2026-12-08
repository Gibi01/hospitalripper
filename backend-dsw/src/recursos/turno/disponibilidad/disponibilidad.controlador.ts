import type { Request, Response } from 'express';
import { BadRequestError, NotFoundError } from '../../../shared/http/errores.js';
import { orm } from '../../../shared/db/orm.js';
import { parsearIdNumerico } from '../../../shared/http/validacion.js';
import { Doctor } from '../../doctor/doctor.entidad.js';
import { Especialidad } from '../../especialidad/especialidad.entidad.js';
import { serializarDoctorPublico } from '../serializarDoctorPublico.js';
import { validarFechaTurno } from '../validarFechaTurno.js';
import { buscarHorariosDisponibles } from './buscarHorariosDisponibles.js';

const em = orm.em;

// GET /api/turnos/disponibilidad?doctorId=&fecha=YYYY-MM-DD
export async function consultarDisponibilidadDiariaDoctor(req: Request, res: Response) {
  const matricula = parsearIdNumerico(req.query.doctorId as string);
  const fecha = validarFechaTurno(req.query.fecha);
  const doctor = await em.findOneOrFail(Doctor, { matricula });
  if (!doctor.activo) {
    throw new NotFoundError('Doctor no encontrado');
  }

  const disponibles = await buscarHorariosDisponibles(doctor, fecha);

  res.status(200).json({ message: 'horarios disponibles', data: disponibles });
}

// GET /api/turnos/disponibilidad-especialidad?especialidadId=&fecha=YYYY-MM-DD
// lista los horarios libres de esa especialidad con los doctores que atienden en cada uno.
// aca primero se elige el horario y despues el doctor
export async function consultarDisponibilidadDiariaEspecialidad(req: Request, res: Response) {
  const idEspecialidad = parsearIdNumerico(req.query.especialidadId as string);
  const fecha = validarFechaTurno(req.query.fecha);
  const especialidad = await em.findOneOrFail(
    Especialidad,
    { idEspecialidad },
    { populate: ['doctores', 'doctores.usuario', 'doctores.especialidades'] }
  );

  const disponibles: { fechaHoraTurno: Date; doctor: ReturnType<typeof serializarDoctorPublico> }[] = [];

  for (const doctor of especialidad.doctores) {
    if (!doctor.activo) {
      continue;
    }

    const horariosDisponibles = await buscarHorariosDisponibles(doctor, fecha);
    for (const horario of horariosDisponibles) {
      disponibles.push({ fechaHoraTurno: horario, doctor: serializarDoctorPublico(doctor) });
    }
  }

  disponibles.sort((a, b) => a.fechaHoraTurno.getTime() - b.fechaHoraTurno.getTime());

  res.status(200).json({ message: 'turnos disponibles para la especialidad', data: disponibles });
}

function diasDelMes(anio: number, mes: number): string[] {
  const cantidadDias = new Date(anio, mes, 0).getDate();
  const dias: string[] = [];
  for (let dia = 1; dia <= cantidadDias; dia++) {
    dias.push(`${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`);
  }
  return dias;
}

function validarAnioMes(anio: unknown, mes: unknown): { anio: number; mes: number } {
  const anioNum = Number(anio);
  const mesNum = Number(mes);
  if (!Number.isInteger(anioNum) || !Number.isInteger(mesNum) || mesNum < 1 || mesNum > 12) {
    throw new BadRequestError('anio y mes son obligatorios (mes entre 1 y 12)');
  }
  return { anio: anioNum, mes: mesNum };
}

// GET /api/turnos/disponibilidad-mes?doctorId=&anio=&mes=
// para pintar el calendario: que dias del mes tienen al menos un horario libre con ese doctor
export async function consultarDisponibilidadMensualDoctor(req: Request, res: Response) {
  const matricula = parsearIdNumerico(req.query.doctorId as string);
  const { anio, mes } = validarAnioMes(req.query.anio, req.query.mes);
  const doctor = await em.findOneOrFail(Doctor, { matricula });
  if (!doctor.activo) {
    throw new NotFoundError('Doctor no encontrado');
  }

  const fechasConDisponibilidad: string[] = [];
  for (const fecha of diasDelMes(anio, mes)) {
    const horariosDisponibles = await buscarHorariosDisponibles(doctor, fecha);
    if (horariosDisponibles.length > 0) {
      fechasConDisponibilidad.push(fecha);
    }
  }

  res.status(200).json({ message: 'fechas con disponibilidad', data: fechasConDisponibilidad });
}

// GET /api/turnos/disponibilidad-mes-especialidad?especialidadId=&anio=&mes=
// mismo criterio que arriba pero mirando todos los doctores activos de la especialidad
export async function consultarDisponibilidadMensualEspecialidad(req: Request, res: Response) {
  const idEspecialidad = parsearIdNumerico(req.query.especialidadId as string);
  const { anio, mes } = validarAnioMes(req.query.anio, req.query.mes);
  const especialidad = await em.findOneOrFail(Especialidad, { idEspecialidad }, { populate: ['doctores'] });
  const doctoresActivos = especialidad.doctores.getItems().filter((d) => d.activo);

  const fechasConDisponibilidad: string[] = [];
  for (const fecha of diasDelMes(anio, mes)) {
    let hayDisponibilidad = false;
    for (const doctor of doctoresActivos) {
      const horariosDisponibles = await buscarHorariosDisponibles(doctor, fecha);
      if (horariosDisponibles.length > 0) {
        hayDisponibilidad = true;
        break;
      }
    }
    if (hayDisponibilidad) {
      fechasConDisponibilidad.push(fecha);
    }
  }

  res.status(200).json({ message: 'fechas con disponibilidad', data: fechasConDisponibilidad });
}
