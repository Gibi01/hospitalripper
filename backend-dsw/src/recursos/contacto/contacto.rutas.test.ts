import express from 'express';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ obtenerTransporte: vi.fn(), enviar: vi.fn() }));

vi.mock('../../shared/config/config.js', () => ({
  config: {
    contactoEmail: 'hospital@example.com',
    auth: { origin: 'https://hospital.example.com' },
  },
}));
vi.mock('../../shared/correo/correo.js', () => ({ obtenerTransporteCorreo: mocks.obtenerTransporte }));

import { manejadorErrores } from '../../shared/http/manejadorErrores.js';
import contactoRouter from './contacto.rutas.js';

const app = express();
app.use(express.json());
app.use('/api/contacto', contactoRouter);
app.use(manejadorErrores);

const mensaje = {
  nombre: 'áña María', email: 'ana@example.com', mensaje: 'Consulta de prueba.',
};

beforeEach(() => {
  mocks.enviar.mockReset();
  mocks.obtenerTransporte.mockReturnValue(mocks.enviar);
});

it('envía el formulario al buzón configurado y permite responder al correo de quien escribió', async () => {
  mocks.enviar.mockResolvedValue('correo-prueba');
  await request(app).post('/api/contacto').send({
    ...mensaje, destinatario: 'otro@example.com', apellido: 'Pérez', dni: '12345678', telefono: '543511234567',
  }).expect(204);
  expect(mocks.enviar).toHaveBeenCalledWith(expect.objectContaining({
    destinatario: 'hospital@example.com',
    responderA: 'ana@example.com',
    texto: 'Nombre: Áña María\nCorreo: ana@example.com\n\nConsulta de prueba.',
  }));
});

it.each([
  { nombre: 'Ana7' },
  { email: 'incorrecto' },
  { mensaje: '' },
  { mensaje: 'a'.repeat(500) + ' ' },
])('rechaza los datos inválidos antes de llamar al proveedor (%o)', async datosInvalidos => {
  await request(app).post('/api/contacto').send({ ...mensaje, ...datosInvalidos }).expect(400);
  expect(mocks.enviar).not.toHaveBeenCalled();
});

it('comunica el fallo del proveedor sin confirmar el envío', async () => {
  mocks.enviar.mockRejectedValue(new Error('Error de prueba'));
  await request(app).post('/api/contacto').send(mensaje).expect(502);
});

it('informa que el formulario no está disponible cuando no hay proveedor', async () => {
  mocks.obtenerTransporte.mockReturnValue(null);
  await request(app).post('/api/contacto').send(mensaje).expect(503);
  expect(mocks.enviar).not.toHaveBeenCalled();
});
