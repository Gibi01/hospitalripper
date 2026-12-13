import { api, type ApiResponse } from "../http/api";

export interface BloqueAgenda {
  fecha: string;
  horaInicio: string;
  horaFin: string;
  duracionTurnoMinutos: number;
  terminaDiaSiguiente?: boolean;
}

interface Agenda extends BloqueAgenda {
  id: number;
  doctor: { matricula: number; nombre: string; apellido: string };
}

export interface AgendaMensual {
  version: number; activo: boolean; bloques: Agenda[];
  sinDuracion: { id: number; fechaHoraTurno: string }[];
}
export interface ImpactoAgenda {
  version: number; token: string;
  excepciones: { id: number; fechaHoraTurno: string; duracionTurnoMinutos: number }[];
}
export async function obtenerAgenda(doctorId: number) {
  return (await api.get<ApiResponse<AgendaMensual>>(`/agendas/mensual/${doctorId}`)).data;
}
export async function revisarAgenda(doctorId: number, version: number, bloques: BloqueAgenda[]) {
  return (await api.post<ApiResponse<ImpactoAgenda>>(`/agendas/mensual/${doctorId}/previsualizar`, { version, bloques })).data;
}
export async function guardarAgenda(doctorId: number, version: number, bloques: BloqueAgenda[], token: string, aceptarExcepciones: boolean) {
  return api.put(`/agendas/mensual/${doctorId}`, { version, bloques, token, aceptarExcepciones });
}
export async function completarDuracion(doctorId: number, turnoId: number, duracionTurnoMinutos: number) {
  return api.patch(`/agendas/mensual/${doctorId}/duraciones/${turnoId}`, { duracionTurnoMinutos });
}
