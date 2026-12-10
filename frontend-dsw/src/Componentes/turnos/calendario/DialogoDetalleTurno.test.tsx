import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import DialogoDetalleTurno from './DialogoDetalleTurno';

it('pide un solo motivo y muestra el campo libre únicamente con Otro motivo', async () => {
  const user = userEvent.setup();
  const props = {
    turno: {
      id: 1,
      estado: 'pendiente' as const,
      fechaHoraTurno: '2030-01-01T10:00:00-03:00',
      doctor: { matricula: 1, nombre: 'Laura', apellido: 'Méndez' },
    } as NonNullable<React.ComponentProps<typeof DialogoDetalleTurno>['turno']>,
    medico: false,
    accion: 'cancelar' as const,
    ocupado: false,
    error: '',
    ahora: 0,
    motivos: [{ id: 1, descripcion: 'Cambio de horario' }],
    motivo: '',
    cambiarMotivoId: vi.fn(),
    cambiarMotivo: vi.fn(),
    prepararAccion: vi.fn(),
    volverAlDetalle: vi.fn(),
    cerrar: vi.fn(),
    confirmarAccion: vi.fn(),
  };
  const { rerender } = render(<DialogoDetalleTurno {...props} motivoId="" />);
  const boton = screen.getByRole('button', { name: 'Confirmar cancelación' });
  expect(boton).toBeDisabled();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

  await user.click(screen.getByRole('combobox'));
  const opciones = screen.getAllByRole('option');
  expect(opciones.at(-1)).toHaveTextContent(/^Otro motivo$/);
  await user.click(opciones.at(-1)!);
  expect(props.cambiarMotivoId).toHaveBeenCalledWith('otro');

  rerender(<DialogoDetalleTurno {...props} motivoId="otro" motivo="  " />);
  expect(screen.getByRole('textbox', { name: 'Motivo de cancelación personalizado' })).toBeVisible();
  expect(boton).toBeDisabled();
  rerender(<DialogoDetalleTurno {...props} motivoId="otro" motivo="Surgió un imprevisto" />);
  expect(boton).toBeEnabled();
  rerender(<DialogoDetalleTurno {...props} motivoId="1" motivo="Surgió un imprevisto" />);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(boton).toBeEnabled();
});
