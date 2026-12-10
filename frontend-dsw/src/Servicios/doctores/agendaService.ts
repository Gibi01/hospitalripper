import { api, type ApiResponse } from "../http/api";

export interface BloqueAgenda {
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
  duracionTurnoMinutos: number;
  terminaDiaSiguiente?: boolean;
}

interface Agenda extends BloqueAgenda {
  id: number;
  doctor: { matricula: number; nombre: string; apellido: string };
}

export interface SemanaAgenda {
  version: number; activo: boolean; bloques: Agenda[];
  sinDuracion: { id: number; fechaHoraTurno: string }[];
}
export interface ImpactoAgenda {
  version: number; token: string;
  excepciones: { id: number; fechaHoraTurno: string; duracionTurnoMinutos: number }[];
}
export async function obtenerSemana(doctorId: number) {
  return (await api.get<ApiResponse<SemanaAgenda>>(`/agendas/semanal/${doctorId}`)).data;
}
export async function revisarSemana(doctorId: number, version: number, bloques: BloqueAgenda[]) {
  return (await api.post<ApiResponse<ImpactoAgenda>>(`/agendas/semanal/${doctorId}/previsualizar`, { version, bloques })).data;
}
export async function guardarSemana(doctorId: number, version: number, bloques: BloqueAgenda[], token: string, aceptarExcepciones: boolean) {
  return api.put(`/agendas/semanal/${doctorId}`, { version, bloques, token, aceptarExcepciones });
}
export async function completarDuracion(doctorId: number, turnoId: number, duracionTurnoMinutos: number) {
  return api.patch(`/agendas/semanal/${doctorId}/duraciones/${turnoId}`, { duracionTurnoMinutos });
}
