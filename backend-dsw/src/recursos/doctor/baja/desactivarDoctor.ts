import { LockMode, type EntityManager } from '@mikro-orm/core';
import type { Doctor } from '../doctor.entidad.js';
import { Turno } from '../../turno/turno.entidad.js';
import { encolarNotificacion } from '../../turno/notificacionTurno.servicio.js';

export async function desactivarDoctor(tx: EntityManager, doctor: Doctor) {
  doctor.activo = false;
  const turnos = await tx.find(Turno, { doctor, estado: 'pendiente', fechaHoraTurno: { $gte: new Date() } },
    { populate: ['usuario', 'doctor.usuario'], lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true });
  for (const turno of turnos) {
    turno.estado = 'cancelado';
    turno.fechaHoraCancelacion = new Date();
    turno.motivoCancelacion = 'Baja del profesional';
    encolarNotificacion(tx, turno, 'cancelado');
  }
  return turnos.length;
}
