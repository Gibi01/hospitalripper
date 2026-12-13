import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Contacto from './Contacto';

afterEach(() => vi.unstubAllGlobals());

it.each([true, false])('envía el formulario y maneja la respuesta del backend (éxito: %s)', async exito => {
  const mensaje = 'Prueba de Contacto.';
  const enviar = vi.fn().mockResolvedValue(exito
    ? new Response(null, { status: 204 })
    : Response.json({ message: 'El formulario de contacto no está disponible en este momento.' }, { status: 503 }));
  vi.stubGlobal('fetch', enviar);

  render(<MemoryRouter><Contacto /></MemoryRouter>);
  for (const [campo, valor] of [
    ['Nombre', 'ana7'], ['Correo electrónico', 'ana@example.com'], ['Mensaje', mensaje],
  ]) {
    fireEvent.change(screen.getByRole('textbox', { name: new RegExp(campo, 'i') }), { target: { value: valor } });
  }
  await userEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));

  expect(enviar).toHaveBeenCalledOnce();
  expect(enviar).toHaveBeenCalledWith(expect.stringMatching(/\/contacto$/), expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({ nombre: 'Ana', email: 'ana@example.com', mensaje }),
  }));
  expect(await screen.findByRole('alert')).toHaveTextContent(exito
    ? 'Tu mensaje se envió correctamente.'
    : 'El formulario de contacto no está disponible en este momento.');
  expect(screen.getByRole('textbox', { name: /mensaje/i })).toHaveValue(exito ? '' : mensaje);
  expect(screen.getByRole('textbox', { name: /mensaje/i }))
    .toHaveAccessibleDescription(new RegExp(`^${exito ? 0 : mensaje.length}/500 caracteres`));
});

it('actualiza el contador y limita el mensaje a 500 caracteres', () => {
  render(<MemoryRouter><Contacto /></MemoryRouter>);
  const mensaje = screen.getByRole('textbox', { name: /mensaje/i });
  expect(mensaje).toHaveAccessibleDescription(/^0\/500 caracteres/);
  fireEvent.change(mensaje, { target: { value: 'a'.repeat(501) } });
  expect(mensaje).toHaveValue('a'.repeat(500));
  expect(mensaje).toHaveAccessibleDescription(/^500\/500 caracteres/);
});
