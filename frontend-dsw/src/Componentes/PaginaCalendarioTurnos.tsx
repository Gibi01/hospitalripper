import { estadosTurno } from '../Tipos/dominio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Container, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import EncabezadoPagina from './EncabezadoPagina';
import CalendarioTurnosReservados from './CalendarioTurnosReservados';
import { api, type ApiResponse } from '../Servicios/api';
import { cancelarTurno, marcarTurnoAsistido } from '../Servicios/turnosService';
import { getMotivosCancelacion } from '../Servicios/motivoCancelacionService';
import type { EstadoTurno, MotivoCancelacion, Turno, TurnoParaDoctor } from '../Tipos/dominio';

import DialogoDetalleTurno, { type AccionTurno } from '../turnos/calendario/DialogoDetalleTurno';

export default function PaginaCalendarioTurnos({ medico = false }: { medico?: boolean }) {
  const [params] = useSearchParams();
  const [estado, setEstado] = useState<EstadoTurno | 'todos'>(medico || params.get('pendientes') === '1' ? 'pendiente' : 'todos');
  const [rango, setRango] = useState({ desde: '', hasta: '' });
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [seleccionado, setSeleccionado] = useState<TurnoParaDoctor | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [accion, setAccion] = useState<AccionTurno | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [motivos, setMotivos] = useState<MotivoCancelacion[]>([]);
  const [motivoId, setMotivoId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [ahora, setAhora] = useState(() => Date.now());
  const rangoActual = useRef('');

  useEffect(() => {
    const intervalo = setInterval(() => setAhora(Date.now()), 30000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    if (!medico) {
      getMotivosCancelacion().then(setMotivos).catch(() => {});
    }
  }, [medico]);

  const cambiarRango = useCallback((nuevoRango: typeof rango) => {
    const clave = nuevoRango.desde + nuevoRango.hasta;
    if (rangoActual.current === clave) {
      return;
    }

    rangoActual.current = clave;
    setCargando(true);
    setError('');
    setTurnos([]);
    setRango(nuevoRango);
  }, []);

  useEffect(() => {
    if (!rango.desde) {
      return;
    }

    let consultaVigente = true;
    const parametros = new URLSearchParams(rango);
    const listado = medico ? 'atiendo' : 'mios';

    api.get<ApiResponse<Turno[]>>(`/turnos/${listado}?${parametros}`)
      .then(respuesta => {
        if (consultaVigente) setTurnos(respuesta.data);
      })
      .catch(error => {
        if (consultaVigente) setError(String(error.message));
      })
      .finally(() => {
        if (consultaVigente) setCargando(false);
      });

    return () => {
      consultaVigente = false;
    };
  }, [rango, medico, revision]);

  function recargarTurnos() {
    setCargando(true);
    setSeleccionado(null);
    setError('');
    setRevision(revision => revision + 1);
  }

  async function cargarDetalleTurno(turno: Turno) {
    if (ocupado) {
      return;
    }

    setError('');
    setOcupado(true);
    try {
      const respuesta = await api.get<ApiResponse<TurnoParaDoctor>>(`/turnos/${turno.id}`);
      setSeleccionado(respuesta.data);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo consultar el turno');
    } finally {
      setOcupado(false);
    }
  }

  function prepararAccionTurno(siguienteAccion: AccionTurno) {
    if (siguienteAccion === 'cancelar') {
      setMotivo('');
      setMotivoId('');
    }
    setAccion(siguienteAccion);
  }

  function cerrarDetalleTurno() {
    if (!ocupado) {
      setSeleccionado(null);
      setAccion(null);
    }
  }

  async function confirmarAccionTurno() {
    if (!seleccionado || !accion) {
      return;
    }

    setOcupado(true);
    setError('');
    try {
      if (accion === 'cancelar') {
        const idMotivoPreestablecido = motivoId ? Number(motivoId) : null;
        await cancelarTurno(seleccionado.id, motivo, idMotivoPreestablecido);
      } else {
        await marcarTurnoAsistido(seleccionado.id);
      }

      setAccion(null);
      recargarTurnos();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo actualizar el turno');
    } finally {
      setOcupado(false);
    }
  }

  const turnosVisibles = turnos.filter(turno => estado === 'todos' || turno.estado === estado);

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <EncabezadoPagina>
        <Typography variant="h4" component="h1">
          {medico ? 'Turnos a atender' : 'Mis turnos'}
        </Typography>
        <Typography color="text.secondary">
          {medico ? 'Consultá tus pacientes y registrá la atención.' : 'Consultá tus próximas consultas y tu historial.'} Horarios de Argentina.
        </Typography>
      </EncabezadoPagina>
      <Stack direction="row" spacing={2} sx={{ my: 3 }}>
        <TextField
          select
          label="Estado"
          value={estado}
          onChange={evento => {
            setEstado(evento.target.value as typeof estado);
            setSeleccionado(null);
          }}
          sx={{ minWidth: 190 }}
        >
          <MenuItem value="todos">Todos</MenuItem>
          {Object.entries(estadosTurno).map(([valor, texto]) => (
            <MenuItem key={valor} value={valor}>{texto}</MenuItem>
          ))}
        </TextField>
        <Button onClick={recargarTurnos} disabled={cargando || ocupado}>Actualizar</Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {(cargando || ocupado) && <LinearProgress aria-label="Cargando turnos" />}
      <Paper variant="outlined" sx={{ p: { xs: 1, md: 3 } }}>
        <CalendarioTurnosReservados
          cargando={cargando}
          turnos={turnosVisibles}
          medico={medico}
          onRango={cambiarRango}
          onSeleccionar={cargarDetalleTurno}
        />
        {!cargando && !turnosVisibles.length && (
          <Alert severity="info" sx={{ mt: 2 }}>
            No hay turnos en este período con el estado seleccionado.
          </Alert>
        )}
      </Paper>

      <DialogoDetalleTurno
        turno={seleccionado}
        medico={medico}
        accion={accion}
        ocupado={ocupado}
        error={error}
        ahora={ahora}
        motivos={motivos}
        motivoId={motivoId}
        motivo={motivo}
        cambiarMotivoId={setMotivoId}
        cambiarMotivo={setMotivo}
        prepararAccion={prepararAccionTurno}
        volverAlDetalle={() => setAccion(null)}
        cerrar={cerrarDetalleTurno}
        confirmarAccion={confirmarAccionTurno}
      />
    </Container>
  );
}
