import { LockMode, type EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { Turno } from './turno.entidad.js';
import { NotificacionTurno, type TipoNotificacionTurno } from './notificacionTurno.entidad.js';

import { obtenerTransporteCorreo, type TransporteCorreo } from '../../shared/correo/correo.js';
const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';
type TipoNuevo = Exclude<TipoNotificacionTurno, 'recordatorio' | 'asistido'>;
const recordatorios = [
  { tipo: 'recordatorio_24h', horas: 24, hastaHorasAntes: 2 },
  { tipo: 'recordatorio_2h', horas: 2, hastaHorasAntes: 0 },
] as const;

function fechaLegible(fecha: Date): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: ZONA_HORARIA,
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(fecha);
}

function contenido(turno: Turno, tipo: TipoNuevo): { asunto: string; texto: string } {
  const { usuario, tratamiento } = turno.doctor;
  const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`;
  const profesional = tratamiento ? `${tratamiento}. ${nombreCompleto}` : nombreCompleto;
  const detalle = `Turno del ${fechaLegible(turno.fechaHoraTurno)} con ${profesional}.`;
  switch (tipo) {
    case 'recordatorio_24h':
    case 'recordatorio_2h':
      return { asunto: 'Recordatorio de turno en Hospital Ripper', texto: `Hola ${turno.usuario.nombre}: te recordamos que tenés un turno. ${detalle}` };
    case 'no_asistido':
      return { asunto: 'Tu turno fue marcado como no asistido', texto: `Hola ${turno.usuario.nombre}: tu turno fue marcado como no asistido. ${detalle}` };
    case 'cancelado':
      return { asunto: 'Confirmación de cancelación de turno', texto: `Hola ${turno.usuario.nombre}: tu turno se canceló correctamente. ${detalle}` };
    case 'cancelado_doctor':
      return { asunto: 'Un paciente canceló un turno', texto: `Hola ${usuario.nombre}: un paciente canceló el turno del ${fechaLegible(turno.fechaHoraTurno)}. Podés consultar el cambio en tu agenda.` };
  }
}

// Se crea junto con el cambio de estado y se persiste en el mismo flush/transaction.
export function encolarNotificacion(em: EntityManager, turno: Turno, tipo: TipoNuevo): void {
  const { asunto, texto } = contenido(turno, tipo);
  em.create(NotificacionTurno, {
    turno,
    tipo,
    destinatario: tipo === 'cancelado_doctor' ? turno.doctor.usuario.email : turno.usuario.email,
    asunto,
    texto,
    estado: 'pendiente',
    intentos: 0,
    creadaEn: new Date(),
    proximoIntentoEn: new Date(),
  });
}

export async function encolarRecordatorios(ahora = new Date()): Promise<void> {
  const em = orm.em.fork();
  for (const { tipo, horas, hastaHorasAntes } of recordatorios) {
    const desde = new Date(+ahora + hastaHorasAntes * HORA);
    const hasta = new Date(+ahora + horas * HORA);
    // El margen de un minuto cubre reservas hechas justo en el límite de la ventana.
    const filtros = { estado: 'pendiente' as const, fechaHoraTurno: { $gt: desde, $lte: hasta } };
    const candidatos = await em.createQueryBuilder(Turno, 't').select('id')
      .where(filtros)
      .andWhere('TIMESTAMPDIFF(SECOND, t.fecha_hora_emision, t.fecha_hora_turno) >= ?', [horas * 3600 - 60])
      .andWhere('NOT EXISTS (SELECT 1 FROM notificacion_turno n WHERE n.turno_id = t.id AND n.tipo = ?)', [tipo])
      .orderBy({ fechaHoraTurno: 'asc' }).limit(100).getResultList();

    for (const { id } of candidatos) {
      await em.transactional(async tx => {
        const turno = await tx.findOne(Turno, { id, ...filtros }, {
          lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true,
          populate: ['usuario', 'doctor.usuario'],
        });
        if (turno && !(await tx.count(NotificacionTurno, { turno, tipo }))) {
          encolarNotificacion(tx, turno, tipo);
        }
      });
    }
  }
}

async function procesarNotificaciones(enviarCorreo: TransporteCorreo): Promise<void> {
  const ahora = new Date();
  const em = orm.em.fork();
  const trabajos = await em.find(NotificacionTurno, {
    estado: { $in: ['pendiente', 'procesando'] },
    proximoIntentoEn: { $lte: ahora },
  }, { orderBy: { creadaEn: 'asc' }, limit: 100 });

  for (const trabajo of trabajos) {
    const tx = orm.em.fork();
    const reclamados = await tx.nativeUpdate(NotificacionTurno, {
      id: trabajo.id,
      estado: { $in: ['pendiente', 'procesando'] },
      proximoIntentoEn: { $lte: new Date() },
    }, {
      estado: 'procesando',
      proximoIntentoEn: new Date(Date.now() + 10 * MINUTO),
    });
    if (reclamados !== 1) continue;

    const notificacion = await tx.findOneOrFail(NotificacionTurno, { id: trabajo.id }, { populate: ['turno'] });
    const turno = notificacion.turno;
    const recordatorio = recordatorios.find(({ tipo }) => tipo === notificacion.tipo);
    const vencio = Date.now() - +notificacion.creadaEn >= 24 * HORA;
    if (notificacion.tipo === 'recordatorio' || notificacion.tipo === 'asistido' || vencio
      || (notificacion.tipo === 'no_asistido' && turno.estado === 'cancelado')
      || (recordatorio && (turno.estado !== 'pendiente'
        || +turno.fechaHoraTurno <= Date.now() + recordatorio.hastaHorasAntes * HORA))) {
      await tx.nativeUpdate(NotificacionTurno, { id: trabajo.id, estado: 'procesando' }, { estado: 'omitido' });
      continue;
    }

    try {
      const proveedorId = await enviarCorreo({
        destinatario: notificacion.destinatario,
        asunto: notificacion.asunto,
        texto: notificacion.texto,
        claveIdempotencia: `turnos/${notificacion.id}/${notificacion.creadaEn.toISOString()}`,
      });
      await tx.nativeUpdate(NotificacionTurno, { id: trabajo.id, estado: 'procesando' }, {
        estado: 'enviado',
        enviadaEn: new Date(),
        proveedorId,
        ultimoError: null,
      });
    } catch (error) {
      const intentos = notificacion.intentos + 1;
      const espera = Math.min(60, 2 ** Math.min(intentos, 6)) * MINUTO;
      await tx.nativeUpdate(NotificacionTurno, { id: trabajo.id, estado: 'procesando' }, {
        estado: 'pendiente',
        intentos,
        proximoIntentoEn: new Date(Date.now() + espera),
        ultimoError: String(error).slice(0, 1000),
      });
      console.error(`Falló el correo del turno ${turno.id} (${notificacion.tipo})`, error);
    }
  }
}

let ejecutando = false;

export async function despacharNotificacionesTurnos(programarRecordatorios = false): Promise<void> {
  const enviarCorreo = obtenerTransporteCorreo();
  if (ejecutando || !enviarCorreo) return;
  ejecutando = true;
  try {
    if (programarRecordatorios) await encolarRecordatorios();
    await procesarNotificaciones(enviarCorreo);
  } catch (error) {
    console.error('Error procesando notificaciones de turnos', error);
  } finally {
    ejecutando = false;
  }
}

export function iniciarNotificacionesTurnos(): void {
  if (!obtenerTransporteCorreo()) {
    console.warn('Correos desactivados: no hay un proveedor configurado');
    return;
  }
  void despacharNotificacionesTurnos(true);
  setInterval(() => { void despacharNotificacionesTurnos(true); }, MINUTO).unref();
}
