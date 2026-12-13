import { LockMode, type EntityManager } from '@mikro-orm/core';
import { createHash } from 'node:crypto';
import { Doctor } from '../doctor/doctor.entidad.js';
import { Turno } from '../turno/turno.entidad.js';
import { Agenda } from './agenda.entidad.js';
import { CambioAgenda } from './cambioAgenda.entidad.js';
import { ForbiddenError } from '../../shared/http/errores.js';
import { fechaLocal, generarIntervalos, inicioFecha, type BloqueHorario } from './horarios.js';

export const datosBloque = (b: BloqueHorario) => ({ fecha: b.fecha, diaSemana: b.fecha ? new Date(inicioFecha(b.fecha)).getUTCDay() : b.diaSemana, horaInicio: b.horaInicio, horaFin: b.horaFin, duracionTurnoMinutos: b.duracionTurnoMinutos, terminaDiaSiguiente: b.terminaDiaSiguiente ?? false });

export async function bloquearDoctor(tx: EntityManager, matricula: number) {
  return tx.findOneOrFail(Doctor, { matricula }, { lockMode: LockMode.PESSIMISTIC_WRITE, refresh: true });
}
export function autorizarAgenda(doctor: Doctor, usuario: { id: number; rol: string }) {
  if (usuario.rol !== 'admin' && (usuario.rol !== 'doctor' || doctor.usuario.id !== usuario.id)) throw new ForbiddenError('Solo podés administrar tu propia agenda');
}

// Se recupera únicamente cuando hay una coincidencia inequívoca. Nunca se inventa una duración.
export async function recuperarDuraciones(tx: EntityManager, doctor: Doctor) {
  const bloques = await tx.find(Agenda, { doctor });
  const turnos = await tx.find(Turno, { doctor, duracionTurnoMinutos: null });
  for (const turno of turnos) {
    const candidatas = new Set(generarIntervalos(bloques, fechaLocal(turno.fechaHoraTurno), true)
      .filter(s => +s.inicio === +turno.fechaHoraTurno).map(s => s.duracion));
    if (candidatas.size === 1) turno.duracionTurnoMinutos = [...candidatas][0];
  }
}
export async function impactoAgenda(tx: EntityManager, doctor: Doctor, bloques: BloqueHorario[], anteriores: BloqueHorario[]) {
  const turnos = await tx.find(Turno, { doctor, estado: 'pendiente', fechaHoraTurno: { $gte: new Date() } }, { orderBy: { id: 'asc' }, refresh: true });
  const coincide = (turno: Turno, agenda: BloqueHorario[]) =>
    generarIntervalos(agenda, fechaLocal(turno.fechaHoraTurno)).some(slot =>
      +slot.inicio === +turno.fechaHoraTurno && slot.duracion === turno.duracionTurnoMinutos);
  const excepciones = turnos.filter(t => coincide(t, anteriores) && !coincide(t, bloques))
    .map(t => ({ id: t.id, fechaHoraTurno: t.fechaHoraTurno, duracionTurnoMinutos: t.duracionTurnoMinutos }));
  const token = createHash('sha256').update(JSON.stringify({ version: doctor.versionAgenda, bloques: bloques.map(datosBloque), excepciones })).digest('hex');
  return { excepciones, token, version: doctor.versionAgenda };
}
export function registrarCambio(tx: EntityManager, doctor: Doctor, usuarioId: number, bloques: BloqueHorario[]) {
  doctor.versionAgenda++;
  tx.create(CambioAgenda, { doctor, usuarioId, version: doctor.versionAgenda, fecha: new Date(), bloques: bloques.map(datosBloque) });
}
