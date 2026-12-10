import { api, type ApiResponse } from "../http/api";
import type { Especialidad } from "../../Tipos/dominio";

export async function getEspecialidades(conMedicosActivos = false): Promise<Especialidad[]> {
  const respuesta = await api.get<ApiResponse<Especialidad[]>>(
    conMedicosActivos ? "/especialidades?conMedicosActivos=true" : "/especialidades"
  );
  return respuesta.data;
}

// idEspecialidad lo pone el backend solo (autoincrement), nunca se manda desde el front
export async function crearEspecialidad(
  datos: Pick<Especialidad, "descripcionEsp" | "icono">
): Promise<Especialidad> {
  const respuesta = await api.post<ApiResponse<Especialidad>>("/especialidades", datos);
  return respuesta.data;
}

export async function actualizarEspecialidad(
  idEspecialidad: number,
  datos: Partial<Pick<Especialidad, "descripcionEsp" | "icono">>
): Promise<Especialidad> {
  const respuesta = await api.patch<ApiResponse<Especialidad>>(
    `/especialidades/${idEspecialidad}`,
    datos
  );
  return respuesta.data;
}

export async function eliminarEspecialidad(idEspecialidad: number): Promise<void> {
  await api.delete(`/especialidades/${idEspecialidad}`);
}
