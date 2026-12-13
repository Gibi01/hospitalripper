import { BadRequestError } from '../../shared/http/errores.js';
export interface BloqueHorario {
  diaSemana: number; horaInicio: string; horaFin: string;
  fecha?: string; terminaDiaSiguiente?: boolean; duracionTurnoMinutos: number;
}
export const MINUTO = 60_000;
const DIA = 1440;
export function inicioFecha(fecha: string): number {
  return Date.parse(`${fecha}T00:00:00Z`);
}

export function fechaValida(fecha: unknown): fecha is string {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const inicio = inicioFecha(fecha);
  return Number.isFinite(inicio) && new Date(inicio).toISOString().slice(0, 10) === fecha;
}
export const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
export const seSuperponen = (a: number, b: number, c: number, d: number) => a < d && c < b;
export function validarBloques(bloques: BloqueHorario[]) {
  if (!Array.isArray(bloques)) throw new BadRequestError('Los bloques de agenda deben ser una lista');
  const intervalos: { inicio: number; fin: number }[] = [];
  for (const b of bloques) {
    if (!b || !fechaValida(b.fecha) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.horaInicio) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.horaFin) ||
        (b.terminaDiaSiguiente !== undefined && typeof b.terminaDiaSiguiente !== 'boolean')) throw new BadRequestError('Día u horario inválido');
    const duracion = minutos(b.horaFin) + (b.terminaDiaSiguiente ? DIA : 0) - minutos(b.horaInicio);
    if (duracion <= 0 || duracion > DIA || !Number.isInteger(b.duracionTurnoMinutos) || b.duracionTurnoMinutos <= 0 || duracion % b.duracionTurnoMinutos !== 0) {
      throw new BadRequestError('El bloque debe durar hasta 24 horas y contener turnos completos.');
    }
    const inicio = inicioFecha(b.fecha) / MINUTO + minutos(b.horaInicio);
    intervalos.push({ inicio, fin: inicio + duracion });
  }
  intervalos.sort((a, b) => a.inicio - b.inicio);
  if (intervalos.some((intervalo, i) => i > 0 && intervalo.inicio < intervalos[i - 1].fin)) {
    throw new BadRequestError('Los bloques del profesional se superponen');
  }
}
// Horarios del sanatorio en Argentina (UTC-03), independientes de la zona del servidor.
export function fechaLocal(fecha: Date) { return new Date(fecha.getTime() - 3 * 60 * MINUTO).toISOString().slice(0, 10); }
export function generarIntervalos(bloques: BloqueHorario[], fecha: string, incluirHistoricos = false) {
  const inicioDia = new Date(`${fecha}T00:00:00-03:00`).getTime();
  const diaSemana = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  const intervalos: { inicio: Date; fin: Date; duracion: number }[] = [];
  for (const b of bloques) {
    if (!Number.isInteger(b.duracionTurnoMinutos) || b.duracionTurnoMinutos <= 0) continue;
    for (const desplazamiento of [-1, 0]) {
      const fechaBloque = fechaLocal(new Date(inicioDia + desplazamiento * DIA * MINUTO));
      if (b.fecha ? b.fecha !== fechaBloque
        : !incluirHistoricos || b.diaSemana !== (diaSemana + desplazamiento + 7) % 7) continue;
      const inicio = inicioDia + (desplazamiento * DIA + minutos(b.horaInicio)) * MINUTO;
      const fin = inicioDia + (desplazamiento * DIA + minutos(b.horaFin) + (b.terminaDiaSiguiente ? DIA : 0)) * MINUTO;
      for (let t = inicio; t + b.duracionTurnoMinutos * MINUTO <= fin; t += b.duracionTurnoMinutos * MINUTO) {
        if (t >= inicioDia && t < inicioDia + DIA * MINUTO) intervalos.push({ inicio: new Date(t), fin: new Date(t + b.duracionTurnoMinutos * MINUTO), duracion: b.duracionTurnoMinutos });
      }
    }
  }
  return intervalos.sort((a, b) => +a.inicio - +b.inicio);
}
