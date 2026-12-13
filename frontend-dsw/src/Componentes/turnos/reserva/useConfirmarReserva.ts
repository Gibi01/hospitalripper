import { useState } from "react";
import {
  borrarReservaPendiente,
  guardarReservaPendiente,
  type ReservaPendiente,
} from "../../../Servicios/turnos/reservaPendiente";
import { reservarTurno } from "../../../Servicios/turnos/turnosService";

type SeleccionReserva = Omit<ReservaPendiente, "obraSocialId"> & {
  obraSocialId: Exclude<ReservaPendiente["obraSocialId"], "">;
  especialidadId: number;
  primeraConsulta: boolean;
};

export function useConfirmarReserva() {
  const [reservando, setReservando] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [errorReserva, setErrorReserva] = useState<string | null>(null);

  function limpiarErrorReserva() {
    setErrorReserva(null);
  }

  async function confirmarReserva(
    { especialidadId, primeraConsulta, ...reserva }: SeleccionReserva,
    actualizarDisponibilidad: () => Promise<void>,
  ) {
    if (reservando || confirmado) {
      return;
    }

    guardarReservaPendiente(reserva);
    setReservando(true);
    limpiarErrorReserva();

    try {
      const obraSocialId = reserva.obraSocialId === "sin-obra-social"
        ? null
        : reserva.obraSocialId;

      await reservarTurno(reserva.doctorId, reserva.horario, obraSocialId, especialidadId, primeraConsulta);
      borrarReservaPendiente();
      setConfirmado(true);
    } catch (error) {
      setErrorReserva(error instanceof Error ? error.message : "No se pudo reservar el turno.");
      await actualizarDisponibilidad();
    } finally {
      setReservando(false);
    }
  }

  return { confirmarReserva, confirmado, errorReserva, limpiarErrorReserva, reservando };
}
