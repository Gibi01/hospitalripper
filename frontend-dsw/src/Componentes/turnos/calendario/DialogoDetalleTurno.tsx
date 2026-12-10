import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import { nombreProfesional, estadosTurno, type MotivoCancelacion, type TurnoParaDoctor } from '../../../Tipos/dominio';
import { estiloEtiquetaEstadoTurno } from './coloresEstadoTurno';

const estilos = {
  cancelarTurno: {
    '&:not(.Mui-disabled)': {
      borderColor: 'error.main',
    },
  },
};

export type AccionTurno = 'cancelar' | 'asistio';
export const OTRO_MOTIVO = 'otro';

interface Props {
  turno: TurnoParaDoctor | null;
  medico: boolean;
  accion: AccionTurno | null;
  ocupado: boolean;
  error: string;
  ahora: number;
  motivos: MotivoCancelacion[];
  motivoId: string;
  motivo: string;
  cambiarMotivoId: (id: string) => void;
  cambiarMotivo: (motivo: string) => void;
  prepararAccion: (accion: AccionTurno) => void;
  volverAlDetalle: () => void;
  cerrar: () => void;
  confirmarAccion: () => void;
}

const formatoFechaTurno = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'full',
  timeStyle: 'short',
  timeZone: 'America/Argentina/Buenos_Aires',
});

const VENTANA_ASISTENCIA_MS = 15 * 60_000;

export default function DialogoDetalleTurno({
  turno, medico, accion, ocupado, error, ahora, motivos, motivoId, motivo,
  cambiarMotivoId, cambiarMotivo, prepararAccion, volverAlDetalle, cerrar, confirmarAccion,
}: Props) {
  const fechaTurno = turno ? new Date(turno.fechaHoraTurno) : null;
  const inicio = fechaTurno?.getTime() ?? 0;
  const puedeMarcarAsistencia = ahora >= inicio && ahora <= inicio + VENTANA_ASISTENCIA_MS;
  const esCancelacion = accion === 'cancelar';
  const esOtroMotivo = motivoId === OTRO_MOTIVO;
  const motivoValido = esOtroMotivo ? motivo.trim().length > 0 : motivos.some(opcion => String(opcion.id) === motivoId);
  const motivoGuardado = turno?.motivoCancelacion || turno?.motivoCancelacionPreestablecido?.descripcion;

  return (
    <Dialog open={!!turno} onClose={cerrar} fullWidth maxWidth="sm">
      <DialogTitle>{accion ? 'Confirmar acción' : 'Detalle del turno'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ paddingTop: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {turno && fechaTurno && (
            <>
              <Typography variant="h6">
                {medico
                  ? `${turno.paciente?.nombre ?? ''} ${turno.paciente?.apellido ?? ''}`
                  : nombreProfesional(turno.doctor)}
              </Typography>
              <Typography>{formatoFechaTurno.format(fechaTurno)}</Typography>
              <Typography>
                {turno.duracionTurnoMinutos
                  ? `Duración: ${turno.duracionTurnoMinutos} minutos`
                  : 'Duración histórica pendiente de verificar'}
              </Typography>
              <Typography>{turno.especialidad ?? 'Especialidad sin registro'}</Typography>
              <Typography>Obra social: {turno.obraSocial?.nombre ?? 'Sin obra social'}</Typography>
              {medico && <Typography>DNI: {turno.paciente?.dni ?? 'No informado'}</Typography>}
              <Chip
                label={estadosTurno[turno.estado]}
                sx={{
                  alignSelf: 'start',
                  ...estiloEtiquetaEstadoTurno(turno.estado),
                  height: 40,
                  paddingX: 0.5,
                  fontSize: '1rem',
                  fontWeight: 700,
                }}
              />
              {motivoGuardado && <Alert severity="info">{motivoGuardado}</Alert>}

              {esCancelacion && (
                <>
                  <TextField
                    select
                    label="Motivo de cancelación"
                    value={motivoId}
                    onChange={evento => cambiarMotivoId(evento.target.value)}
                  >
                    {motivos.map(opcion => (
                      <MenuItem key={opcion.id} value={String(opcion.id)}>{opcion.descripcion}</MenuItem>
                    ))}
                    <MenuItem value={OTRO_MOTIVO}>Otro motivo</MenuItem>
                  </TextField>
                  {esOtroMotivo && (
                    <TextField
                      multiline
                      label="Motivo de cancelación personalizado"
                      value={motivo}
                      onChange={evento => cambiarMotivo(evento.target.value)}
                      slotProps={{ htmlInput: { maxLength: 255 } }}
                    />
                  )}
                </>
              )}

              {accion === 'asistio' && (
                <Typography>¿Confirmás el cambio de estado de este turno?</Typography>
              )}
              {!accion && medico && turno.estado === 'pendiente' && (
                <Typography variant="body2">
                  Asistencia: desde el inicio hasta 15 minutos después. La inasistencia se registra
                  automáticamente al vencer el plazo.
                </Typography>
              )}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button disabled={ocupado} onClick={accion ? volverAlDetalle : cerrar}>
          {accion ? 'Volver' : 'Cerrar'}
        </Button>
        {accion && (
          <Button
            disabled={ocupado || (esCancelacion && !motivoValido)}
            variant="contained"
            onClick={confirmarAccion}
          >
            Confirmar {esCancelacion ? 'cancelación' : 'estado'}
          </Button>
        )}
        {!accion && turno?.estado === 'pendiente' && medico && (
          <Button
            color="success"
            disabled={ocupado || !puedeMarcarAsistencia}
            onClick={() => prepararAccion('asistio')}
          >
            Marcar asistencia
          </Button>
        )}
        {!accion && turno?.estado === 'pendiente' && !medico && (
          <Button
            color="error"
            variant="outlined"
            sx={estilos.cancelarTurno}
            disabled={ocupado || ahora >= inicio}
            onClick={() => prepararAccion('cancelar')}
          >
            Cancelar turno
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
