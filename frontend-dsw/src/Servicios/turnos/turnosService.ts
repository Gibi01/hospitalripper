import { api, type ApiResponse } from "../http/api";
import type { Turno, TurnoParaDoctor } from "../../Tipos/dominio";

export async function cancelarTurno(
  id: number,
  motivo: { motivoCancelacion: string; motivoCancelacionPreestablecidoId?: never }
    | { motivoCancelacionPreestablecidoId: number; motivoCancelacion?: never }
): Promise<Turno> {
  const respuesta = await api.patch<ApiResponse<Turno>>(`/turnos/${id}/cancelar`, motivo);
  return respuesta.data;
}

// el doctor confirma que el paciente vino al turno
export async function marcarTurnoAsistido(id: number): Promise<TurnoParaDoctor> {
  const respuesta = await api.patch<ApiResponse<TurnoParaDoctor>>(`/turnos/${id}/asistio`, {});
  return respuesta.data;
}

// horarios libres de un doctor en una fecha (YYYY-MM-DD), el backend lo arma a partir de su agenda descontando lo reservado
export async function getDisponibilidadDoctor(doctorId: number, fecha: string): Promise<string[]> {
  const respuesta = await api.get<ApiResponse<string[]>>(
    `/turnos/disponibilidad?doctorId=${doctorId}&fecha=${fecha}`
  );
  return respuesta.data;
}

export async function reservarTurno(
  doctorId: number,
  fechaHoraTurno: string,
  obraSocialId: number | null,
  especialidadId: number,
  primeraConsulta: boolean,
): Promise<Turno> {
  const respuesta = await api.post<ApiResponse<Turno>>("/turnos", {
    doctorId,
    fechaHoraTurno,
    obraSocialId,
    especialidadId,
    primeraConsulta,
  });
  return respuesta.data;
}

// fechas (YYYY-MM-DD) del mes que tienen al menos un horario libre con ese doctor,
// para pintar el calendario de reserva
export async function getDisponibilidadMesDoctor(
  doctorId: number,
  anio: number,
  mes: number
): Promise<string[]> {
  const respuesta = await api.get<ApiResponse<string[]>>(
    `/turnos/disponibilidad-mes?doctorId=${doctorId}&anio=${anio}&mes=${mes}`
  );
  return respuesta.data;
}
