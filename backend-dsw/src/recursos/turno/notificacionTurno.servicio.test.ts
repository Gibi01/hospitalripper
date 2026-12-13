import { beforeEach, expect, it, vi } from 'vitest';
import type { EntityManager } from '@mikro-orm/core';
import type { Turno } from './turno.entidad.js';
const mocks = vi.hoisted(() => ({
  find: vi.fn(), nativeUpdate: vi.fn(), findOneOrFail: vi.fn(), enviar: vi.fn(), obtenerTransporte: vi.fn(),
}));
vi.mock('../../shared/db/orm.js', () => ({ orm: { em: { fork: () => mocks } } }));
vi.mock('../../shared/correo/correo.js', () => ({ obtenerTransporteCorreo: mocks.obtenerTransporte }));
vi.mock('./turno.entidad.js', () => ({ Turno: class {} }));
vi.mock('./notificacionTurno.entidad.js', () => ({ NotificacionTurno: class {} }));
import { despacharNotificacionesTurnos, encolarNotificacion } from './notificacionTurno.servicio.js';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.find.mockResolvedValue([{ id: 5 }]);
  mocks.nativeUpdate.mockResolvedValue(1);
  mocks.findOneOrFail.mockResolvedValue({ id: 5, tipo: 'cancelado', turno: { id: 2 }, intentos: 0, creadaEn: new Date() });
  mocks.enviar.mockResolvedValue('correo-id');
  mocks.obtenerTransporte.mockReturnValue(mocks.enviar);
});

it('deja la cola intacta cuando no hay proveedor', async () => {
  mocks.obtenerTransporte.mockReturnValue(null);
  await despacharNotificacionesTurnos();
  expect(mocks.find).not.toHaveBeenCalled();
  expect(mocks.nativeUpdate).not.toHaveBeenCalled();
});

it.each([
  { tratamiento: null, nombreEsperado: 'Ana Pérez' },
  { tratamiento: 'Dra', nombreEsperado: 'Dra. Ana Pérez' },
] as const)('usa el prefijo registrado en el correo ($tratamiento)', ({ tratamiento, nombreEsperado }) => {
  const create = vi.fn();
  const turno = {
    fechaHoraTurno: new Date('2026-12-10T13:30:00Z'),
    doctor: { tratamiento, usuario: { nombre: 'Ana', apellido: 'Pérez' } },
    usuario: { nombre: 'Luis', email: 'paciente@example.com' },
  } as Turno;

  encolarNotificacion({ create } as unknown as EntityManager, turno, 'no_asistido');

  expect(create).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    texto: expect.stringContaining(` con ${nombreEsperado}.`),
  }));
});
it.each([
  ['recordatorio_24h', 'pendiente', 1, false],
  ['recordatorio_24h', 'pendiente', 3, true],
  ['recordatorio_2h', 'cancelado', 1, false],
  ['recordatorio_2h', 'pendiente', -1, false],
  ['recordatorio_2h', 'pendiente', 1, true],
  ['no_asistido', 'cancelado', -1, false],
  ['no_asistido', 'no_asistido', -1, true],
] as const)('valida el aviso %s con estado %s y %i horas restantes', async (tipo, estado, horas, enviar) => {
  mocks.findOneOrFail.mockResolvedValue({
    id: 5, tipo, intentos: 0, creadaEn: new Date(),
    turno: { id: 2, estado, fechaHoraTurno: new Date(Date.now() + horas * 3_600_000) },
  });
  await despacharNotificacionesTurnos();
  expect(mocks.enviar).toHaveBeenCalledTimes(enviar ? 1 : 0);
});

it('envía el aviso de cancelación al correo del médico', () => {
  const create = vi.fn();
  const turno = {
    fechaHoraTurno: new Date('2026-12-10T13:30:00Z'),
    doctor: { usuario: { nombre: 'Ana', apellido: 'Pérez', email: 'medico@example.com' } },
    usuario: { nombre: 'Luis', email: 'paciente@example.com' },
  } as Turno;
  encolarNotificacion({ create } as unknown as EntityManager, turno, 'cancelado_doctor');
  expect(create).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    destinatario: 'medico@example.com',
    tipo: 'cancelado_doctor',
  }));
});

it('conserva el identificador del proveedor al enviar un cambio de estado', async () => {
  await despacharNotificacionesTurnos();
  expect(mocks.nativeUpdate).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), expect.objectContaining({
    estado: 'enviado', proveedorId: 'correo-id', ultimoError: null,
  }));
});
it('omite recordatorios antiguos pendientes tras retirar la funcionalidad', async () => {
  mocks.findOneOrFail.mockResolvedValue({ id: 5, tipo: 'recordatorio', turno: { id: 2 } });
  await despacharNotificacionesTurnos();
  expect(mocks.enviar).not.toHaveBeenCalled();
  expect(mocks.nativeUpdate).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), { estado: 'omitido' });
});
it('no envía un trabajo que reclamó otra instancia', async () => {
  mocks.nativeUpdate.mockResolvedValue(0);
  await despacharNotificacionesTurnos();
  expect(mocks.enviar).not.toHaveBeenCalled();
});
it('mantiene el trabajo pendiente con espera ante un fallo del proveedor', async () => {
  mocks.enviar.mockRejectedValueOnce(new Error('Proveedor HTTP 429'));
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  await despacharNotificacionesTurnos();
  expect(mocks.nativeUpdate).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), expect.objectContaining({
    estado: 'pendiente', intentos: 1, proximoIntentoEn: expect.any(Date),
  }));
  log.mockRestore();
});
