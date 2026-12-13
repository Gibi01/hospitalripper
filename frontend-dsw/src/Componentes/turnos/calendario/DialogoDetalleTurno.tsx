import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import { nombreProfesional, estadosTurno, type MotivoCancelacion, type TurnoParaDoctor } from '../../../Tipos/dominio';
import { estiloEtiquetaEstadoTurno } from './coloresEstadoTurno';

const estilos = {
  datos: {
    margin: 0,
    '& > div': {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '10rem minmax(0, 1fr)' },
      columnGap: 2,
      rowGap: 0.25,
      paddingY: 1,
      borderBottom: 1,
      borderColor: 'divider',
    },
    '& > div:last-child': { borderBottom: 0 },
    '& dt': { color: 'text.secondary' },
    '& dd': { margin: 0, fontWeight: 600, overflowWrap: 'anywhere' },
  },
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
  timeZone: 'America/Argentina/Buenos_Aires',
});

const formatoHoraTurno = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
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
  const puedeCancelar = turno?.estado === 'pendiente' && (medico || ahora < inicio);
  const esCancelacion = accion === 'cancelar';
  const esOtroMotivo = motivoId === OTRO_MOTIVO;
  const motivoValido = esOtroMotivo ? motivo.trim().length > 0 : motivos.some(opcion => String(opcion.id) === motivoId);
  const motivoGuardado = turno?.motivoCancelacion || turno?.motivoCancelacionPreestablecido?.descripcion;

  return (
    <Dialog open={!!turno} onClose={cerrar} fullWidth maxWidth="sm" slotProps={{
      paper: { sx: { borderRadius: 2, margin: { xs: 1.5, sm: 4 }, width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 64px)' } } },
    }}>
      <DialogTitle sx={{
        backgroundColor: 'primary.main',
        color: 'primary.contrastText',
        borderTop: 5,
        borderColor: 'secondary.main',
        paddingY: { xs: 2, sm: 2.5 },
        fontSize: { xs: '1.75rem', sm: '2rem' },
        fontWeight: 750,
        lineHeight: 1.15,
        letterSpacing: '-0.02em',
      }}>
        {accion ? 'Confirmar acción' : 'Detalle del turno'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ paddingTop: 2.5 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {turno && fechaTurno && (
            <>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <Typography variant="h6" component="p">
                    {medico
                      ? `${turno.paciente?.nombre ?? ''} ${turno.paciente?.apellido ?? ''}`
                      : nombreProfesional(turno.doctor)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {turno.especialidad ?? 'Especialidad sin registro'}
                  </Typography>
                </Box>
                <Chip
                  label={estadosTurno[turno.estado]}
                  size="small"
                  sx={{ ...estiloEtiquetaEstadoTurno(turno.estado), fontWeight: 700 }}
                />
              </Stack>

              <Box sx={{
                padding: { xs: 2, sm: 2.5 },
                borderRadius: 1.5,
                borderLeft: 4,
                borderColor: 'error.main',
                bgcolor: 'error.light',
                color: 'error.main',
              }}>
                <Typography sx={{
                  fontSize: { xs: '1rem', sm: '1.1875rem' },
                  fontWeight: 700,
                  '&::first-letter': { textTransform: 'uppercase' },
                }}>
                  {formatoFechaTurno.format(fechaTurno)}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 2, rowGap: 0.5 }}>
                  <Typography component="time" dateTime={turno.fechaHoraTurno} sx={{
                    fontSize: { xs: '2.75rem', sm: '3.25rem' },
                    fontWeight: 750,
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '-0.04em',
                    lineHeight: 1.1,
                  }}>
                    {formatoHoraTurno.format(fechaTurno)}
                  </Typography>
                  <Typography variant="body2" sx={{ marginLeft: 'auto', textAlign: 'right' }}>
                    <strong>Duración:</strong>{' '}
                    {turno.duracionTurnoMinutos
                      ? `${turno.duracionTurnoMinutos} minutos`
                      : 'Pendiente de verificar'}
                  </Typography>
                </Box>
              </Box>

              <Box component="dl" sx={estilos.datos}>
                {medico && (
                  <div>
                    <Typography component="dt" variant="body2">Primera consulta con el profesional</Typography>
                    <Typography component="dd" variant="body2">
                      {turno.primeraConsulta == null ? 'Sin registro' : turno.primeraConsulta ? 'Sí' : 'No'}
                    </Typography>
                  </div>
                )}
                <div>
                  <Typography component="dt" variant="body2">Obra social</Typography>
                  <Typography component="dd" variant="body2">{turno.obraSocial?.nombre ?? 'Sin obra social'}</Typography>
                </div>
                {medico && (
                  <div>
                    <Typography component="dt" variant="body2">DNI</Typography>
                    <Typography component="dd" variant="body2">{turno.paciente?.dni ?? 'No informado'}</Typography>
                  </div>
                )}
              </Box>
              {motivoGuardado && <Alert severity="info">{motivoGuardado}</Alert>}
              {esCancelacion && (
                <>
                  {medico && <Typography>El paciente recibirá un aviso por correo.</Typography>}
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
      <DialogActions disableSpacing sx={{ flexWrap: 'wrap', gap: 1, borderTop: 1, borderColor: 'divider', paddingX: 3, paddingY: 2 }}>
        {accion && <Button disabled={ocupado} onClick={volverAlDetalle}>Volver</Button>}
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
        {!accion && turno?.estado === 'pendiente' && (
          <Button
            color="error"
            variant="outlined"
            sx={estilos.cancelarTurno}
            disabled={ocupado || !puedeCancelar}
            onClick={() => prepararAccion('cancelar')}
          >
            Cancelar turno
          </Button>
        )}
        {!accion && (
          <Button variant="contained" disabled={ocupado} onClick={cerrar} sx={{ marginLeft: 'auto' }}>
            Cerrar
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
