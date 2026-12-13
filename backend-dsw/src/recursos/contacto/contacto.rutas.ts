import { Router } from 'express';
import { config } from '../../shared/config/config.js';
import { obtenerTransporteCorreo } from '../../shared/correo/correo.js';
import { BadRequestError, ErrorApi, ForbiddenError } from '../../shared/http/errores.js';
import { nombrePresentacion } from '../../shared/catalogos/nombreCatalogo.js';

const contactoRouter = Router();
const ventanaMs = 15 * 60_000;
let finVentana = 0;
let envios = 0;

function validarTexto(valor: unknown, etiqueta: string, maximo: number): string {
  const texto = typeof valor === 'string' ? valor : '';
  const limpio = texto.trim();
  if (!limpio || texto.length > maximo) {
    throw new BadRequestError(`${etiqueta} debe tener entre 1 y ${maximo} caracteres.`);
  }
  return limpio;
}

function validarNombre(valor: unknown): string {
  const nombre = validarTexto(valor, 'El nombre', 80);
  if (!/^\p{L}[\p{L}\p{M}]*(?: +\p{L}[\p{L}\p{M}]*)*$/u.test(nombre)) {
    throw new BadRequestError('El nombre solo puede contener letras y espacios.');
  }
  return nombrePresentacion(nombre);
}

contactoRouter.post('/', async (req, res) => {
  const origen = req.get('Origin');
  if (origen && origen !== config.auth.origin) throw new ForbiddenError('Origen de la solicitud no permitido');
  const { nombre, email, mensaje } = req.body ?? {};
  const datos = {
    nombre: validarNombre(nombre),
    email: validarTexto(email, 'El correo', 254),
    mensaje: validarTexto(mensaje, 'El mensaje', 500),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) throw new BadRequestError('Ingresá un correo válido.');

  const enviarCorreo = obtenerTransporteCorreo();
  if (!config.contactoEmail || !enviarCorreo) {
    throw new ErrorApi('El formulario de contacto no está disponible en este momento.', 503);
  }
  const ahora = Date.now();
  if (ahora >= finVentana) {
    finVentana = ahora + ventanaMs;
    envios = 0;
  }
  if (envios >= 30) {
    res.set('Retry-After', String(Math.ceil((finVentana - ahora) / 1000)));
    throw new ErrorApi('Hay demasiados envíos. Probá de nuevo en unos minutos.', 429);
  }
  envios++;

  try {
    await enviarCorreo({
      destinatario: config.contactoEmail,
      responderA: datos.email,
      asunto: 'Nuevo mensaje desde Hospital Ripper',
      texto: [
        `Nombre: ${datos.nombre}`,
        `Correo: ${datos.email}`,
        '',
        datos.mensaje,
      ].join('\n'),
    });
  } catch {
    throw new ErrorApi('No se pudo enviar el mensaje. Probá nuevamente.', 502);
  }
  res.status(204).end();
});

export default contactoRouter;
