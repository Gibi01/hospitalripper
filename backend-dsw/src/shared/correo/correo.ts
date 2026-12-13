export interface Correo {
  claveIdempotencia?: string;
  destinatario: string;
  asunto: string;
  texto: string;
  responderA?: string;
}

export type TransporteCorreo = (correo: Correo) => Promise<string>;

export function obtenerTransporteCorreo(): TransporteCorreo | null {
  const clave = process.env.RESEND_API_KEY?.trim();
  const remitente = process.env.RESEND_FROM?.trim();
  if (!clave || !remitente) return null;

  return async ({ claveIdempotencia, destinatario, asunto, texto, responderA }) => {
    const respuesta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${clave}`,
        'Content-Type': 'application/json',
        ...(claveIdempotencia ? { 'Idempotency-Key': claveIdempotencia } : {}),
      },
      body: JSON.stringify({
        from: remitente,
        to: [destinatario],
        subject: asunto,
        text: texto,
        ...(responderA ? { reply_to: responderA } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!respuesta.ok) throw new Error(`Resend HTTP ${respuesta.status}`);
    const { id: proveedorId } = await respuesta.json() as { id?: string };
    if (!proveedorId) throw new Error('Resend no devolvió un identificador de envío');
    return proveedorId;
  };
}

export async function enviarAvisoCuenta(destinatario: string): Promise<void> {
  try {
    await obtenerTransporteCorreo()?.({
      destinatario,
      asunto: 'Tu cuenta de Hospital Ripper fue creada',
      texto: 'Tu cuenta de Hospital Ripper se creó correctamente. Ya podés iniciar sesión.',
    });
  } catch {
    console.error('No se pudo enviar el aviso de cuenta creada');
  }
}
