import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import RecuperarPassword from './RecuperarPassword';
import { authClient } from '../../Servicios/autenticacion/authClient';

vi.mock('../../Servicios/autenticacion/authClient', () => ({
  authClient: { $fetch: vi.fn() },
}));

function abrirEnlace() {
  render(
    <MemoryRouter initialEntries={['/recuperar-password#token=prueba']}>
      <RecuperarPassword />
    </MemoryRouter>,
  );
}

it('oculta el formulario mientras verifica y al detectar un enlace inválido ofrece solicitar otro', async () => {
  vi.mocked(authClient.$fetch).mockResolvedValueOnce({ data: { valido: false }, error: null });
  abrirEnlace();

  expect(screen.getByRole('status')).toHaveTextContent('Verificando el enlace');
  expect(screen.queryByLabelText(/nueva contraseña/i)).toBeNull();
  expect(await screen.findByRole('alert')).toHaveTextContent('Este enlace venció o ya fue usado');
  expect(screen.queryByLabelText(/nueva contraseña/i)).toBeNull();

  await userEvent.click(screen.getByRole('link', { name: 'Solicitar otro enlace' }));
  expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
});

it('muestra el formulario de contraseña al verificar un enlace vigente', async () => {
  vi.mocked(authClient.$fetch).mockResolvedValueOnce({ data: { valido: true }, error: null });
  abrirEnlace();

  expect(await screen.findByLabelText(/nueva contraseña/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Guardar contraseña' })).toBeInTheDocument();
});
