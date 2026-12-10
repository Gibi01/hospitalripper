export interface Correo {
  id?: number;
  destinatario: string;
  asunto: string;
  texto: string;
  responderA?: string;
}

export type TransporteCorreo = (correo: Correo) => Promise<string>;

// La cola y el formulario permanecen disponibles para conectar un proveedor.
export function obtenerTransporteCorreo(): TransporteCorreo | null {
  return null;
}
