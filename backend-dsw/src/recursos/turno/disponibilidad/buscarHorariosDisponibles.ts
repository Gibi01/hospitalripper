import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../../shared/db/orm.js';
import { Agenda } from '../../agenda/agenda.entidad.js';
import { fechaLocal, generarIntervalos, MINUTO, seSuperponen } from '../../agenda/horarios.js';
import type { Doctor } from '../../doctor/doctor.entidad.js';
import { Turno } from '../turno.entidad.js';

export async function buscarHorariosDisponibles(
  doctor: Doctor,
  fecha: string,
  manager: EntityManager = orm.em,
): Promise<Date[]> {
  const ahora = Date.now();
  const inicioDelDia = new Date(fecha + 'T00:00:00-03:00');
  const minutosPorDia = 1440;
  if (+inicioDelDia + minutosPorDia * MINUTO <= ahora) return [];

  const inicioBusqueda = new Date(+inicioDelDia - minutosPorDia * MINUTO);
  const bloques = await manager.find(Agenda, { doctor, fecha: { $in: [fecha, fechaLocal(inicioBusqueda)] } });
  const horarios = generarIntervalos(bloques, fecha).filter(horario => +horario.inicio >= ahora);
  if (!horarios.length) return [];
  const finBusqueda = new Date(+inicioDelDia + 2 * minutosPorDia * MINUTO);

  const turnosOcupados = await manager.find(Turno, {
    doctor,
    estado: { $in: ['pendiente', 'asistido'] },
    fechaHoraTurno: { $gte: inicioBusqueda, $lt: finBusqueda },
  }, { refresh: true });

  return horarios.filter(horario => {
    const estaOcupado = turnosOcupados.some(turno => {
      // Un histórico ambiguo bloquea conservadoramente hasta que se revise su duración.
      const duracion = turno.duracionTurnoMinutos ?? minutosPorDia;
      const inicioTurno = +turno.fechaHoraTurno;
      const finTurno = inicioTurno + duracion * MINUTO;
      return seSuperponen(+horario.inicio, +horario.fin, inicioTurno, finTurno);
    });

    return !estaOcupado;
  }).map(horario => horario.inicio);
}
