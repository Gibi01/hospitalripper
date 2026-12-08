import { LockMode } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { encolarNotificacion } from './notificacionTurno.servicio.js';
import { Turno } from './turno.entidad.js';

export const MINUTOS_CORTESIA_ASISTENCIA = 15;

export async function marcarNoAsistidosVencidos(): Promise<void> {
  const limite = new Date(Date.now() - MINUTOS_CORTESIA_ASISTENCIA * 60 * 1000);
  const turnos = await orm.em.fork().find(Turno, {
    estado: 'pendiente',
    fechaHoraTurno: { $lt: limite },
  }, { fields: ['id'], limit: 100 });
  for (const turno of turnos) {
    await orm.em.fork().transactional(async (tx) => {
      const actual = await tx.findOne(Turno, { id: turno.id }, {
        populate: ['usuario', 'doctor', 'doctor.usuario'],
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!actual || actual.estado !== 'pendiente' || actual.fechaHoraTurno >= limite) {
        return;
      }
      actual.estado = 'no_asistido';
      encolarNotificacion(tx, actual, 'no_asistido');
    });
  }
}

export function iniciarTareaNoAsistidos(): void {
  setInterval(() => {
    marcarNoAsistidosVencidos().catch(err => {
      console.error('error marcando no-asistidos', err);
    });
  }, 5 * 60 * 1000);
}
