import type { EstadoTurno } from '../../../Tipos/dominio';
import { colores } from '../../../tema';

export const coloresEstadoTurno: Record<EstadoTurno, string> = {
  pendiente: colores.foco,
  cancelado: colores.granate,
  asistido: colores.exito,
  no_asistido: colores.textoSecundario,
};

export function estiloEtiquetaEstadoTurno(estado: EstadoTurno) {
  return estado === 'cancelado'
    ? { backgroundColor: colores.rosaPalido, color: colores.granate }
    : { backgroundColor: coloresEstadoTurno[estado], color: colores.blanco };
}
