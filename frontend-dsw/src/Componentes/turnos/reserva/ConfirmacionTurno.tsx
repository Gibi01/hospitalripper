import { useEffect, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormLabel, MenuItem, Radio, RadioGroup, Stack, TextField, Typography } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import LocalHospitalOutlinedIcon from '@mui/icons-material/LocalHospitalOutlined';
import { nombreProfesional, type Doctor, type ObraSocial } from '../../../Tipos/dominio';
import { formatearFechaHora } from '../../../Utilidades/formatoFechaHora';

const estilos = {
  encabezadoConfirmado: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 1,
  },
  iconoConfirmado: {
    display: 'grid',
    placeItems: 'center',
    width: 88,
    height: 88,
    borderRadius: '50%',
    backgroundColor: 'success.main',
    color: 'common.white',
    boxShadow: '0 0 0 12px rgba(46,125,50,.08)',
    animation: 'confirmar-turno 350ms ease-out both',
    '@keyframes confirmar-turno': {
      from: { opacity: 0, transform: 'scale(.65)' },
      to: { opacity: 1, transform: 'scale(1)' },
    },
    '@media (prefers-reduced-motion: reduce)': {
      animation: 'none',
    },
  },
  resumen: {
    backgroundColor: 'action.hover',
    borderRadius: 2,
    padding: 2,
    marginBottom: 3,
  },
  barraProgreso: {
    height: 4,
    backgroundColor: 'action.hover',
    borderRadius: 1,
    marginTop: 2,
    overflow: 'hidden',
  },
  avanceProgreso: {
    height: '100%',
    backgroundColor: 'primary.main',
    transformOrigin: 'left',
    animation: 'avance-turno 2s linear both',
    '@keyframes avance-turno': {
      from: { transform: 'scaleX(0)' },
      to: { transform: 'scaleX(1)' },
    },
    '@media (prefers-reduced-motion: reduce)': {
      animation: 'none',
    },
  },
  acciones: {
    paddingX: 3,
    paddingBottom: 3,
    gap: 1,
  },
};

interface Props {
  doctor: Doctor;
  horario: string;
  especialidadId: number | "";
  onEspecialidad?: (id: number) => void;
  obrasSociales: ObraSocial[];
  obraSocialId: number | 'sin-obra-social' | '';
  cargandoObrasSociales: boolean;
  reservando: boolean;
  confirmado: boolean;
  error: string | null;
  onObraSocial: (valor: Props['obraSocialId']) => void;
  primeraConsulta: boolean | null;
  onPrimeraConsulta: (valor: boolean) => void;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export default function ConfirmacionTurno({ doctor, horario, especialidadId, onEspecialidad, obrasSociales, obraSocialId, cargandoObrasSociales, reservando, confirmado, error, onObraSocial, primeraConsulta, onPrimeraConsulta, onConfirmar, onCancelar }: Props) {
  const navigate = useNavigate();
  const tituloId = useId();
  const bloqueado = reservando || confirmado;
  const especialidades = doctor.especialidades ?? [];
  const especialidad = especialidades.find(e => e.idEspecialidad === especialidadId);
  const cobertura = obraSocialId === 'sin-obra-social' ? 'Sin obra social' : obrasSociales.find(os => os.id === obraSocialId)?.nombre;

  useEffect(() => {
    if (!confirmado) return;
    const timer = window.setTimeout(() => navigate('/mis-turnos'), 2000);
    return () => window.clearTimeout(timer);
  }, [confirmado, navigate]);

  return (
    <Dialog open fullWidth maxWidth="xs" aria-labelledby={tituloId}
      onClose={() => { if (!bloqueado) onCancelar(); }}
      slotProps={{ paper: { sx: { borderRadius: 2, m: 2, width: 'calc(100% - 32px)' } } }}>
      {confirmado && <Box aria-hidden="true" sx={estilos.encabezadoConfirmado}>
        <Box sx={estilos.iconoConfirmado}><CheckRoundedIcon sx={{ fontSize: 56 }} /></Box>
      </Box>}
      <DialogTitle id={tituloId} sx={{
        textAlign: confirmado ? 'center' : 'left',
        fontWeight: 700,
        paddingTop: 3,
      }}>
        {confirmado ? '¡Tu turno está confirmado!' : 'Confirmar turno'}
      </DialogTitle>
      <DialogContent>
        <Box role="status" aria-live="polite" aria-atomic="true">
          {confirmado && <Typography color="text.secondary" sx={{ textAlign: "center", marginBottom: 3 }}>Tu turno está confirmado. Te esperamos en tu próxima consulta.</Typography>}
          {reservando && <Typography color="text.secondary" sx={{ marginBottom: 2 }}>Estamos confirmando tu turno…</Typography>}
        </Box>
        {error && !confirmado && <Alert severity="error" sx={{ marginBottom: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={estilos.resumen}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <PersonOutlineRoundedIcon color="action" />
            <Box>
              <Typography sx={{ fontWeight: 600 }}>{nombreProfesional(doctor)}</Typography>
              <Typography variant="body2" color="text.secondary">{especialidad?.descripcionEsp}</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <EventOutlinedIcon color="action" /><Typography>{formatearFechaHora(horario)}</Typography>
          </Stack>
          {confirmado && <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <LocalHospitalOutlinedIcon color="action" /><Typography>{cobertura}</Typography>
          </Stack>}
        </Stack>
        {!confirmado && onEspecialidad && especialidades.length > 1 && (
          <TextField select fullWidth label="Especialidad" value={especialidadId} disabled={reservando}
            onChange={e => onEspecialidad(Number(e.target.value))} sx={{ marginBottom: 2 }}>
            {especialidades.map(e => <MenuItem key={e.idEspecialidad} value={e.idEspecialidad}>{e.descripcionEsp}</MenuItem>)}
          </TextField>
        )}
        {!confirmado && onEspecialidad && !especialidades.length && <Alert severity="info" sx={{ marginBottom: 2 }}>El profesional no tiene especialidades disponibles para reservar.</Alert>}
        {!confirmado && (cargandoObrasSociales ? <CircularProgress size={24} aria-label="Cargando obras sociales" /> :
          <TextField
            select
            fullWidth
            label="Obra social a usar en este turno"
            value={obraSocialId}
            disabled={reservando}
            onChange={e => { const valor = e.target.value; onObraSocial(valor === '' || valor === 'sin-obra-social' ? valor : Number(valor)); }}
          >
            <MenuItem value="" disabled>Elegí una opción</MenuItem>
            <MenuItem value="sin-obra-social">Sin obra social</MenuItem>
            {obrasSociales.map(os => <MenuItem key={os.id} value={os.id}>{os.nombre}</MenuItem>)}
          </TextField>)}
        {!confirmado && (
          <FormControl component="fieldset" disabled={reservando} required sx={{ display: 'flex', marginTop: 2 }}>
            <FormLabel component="legend">¿Es tu primera consulta con este profesional?</FormLabel>
            <RadioGroup row name="primera-consulta" value={primeraConsulta === null ? '' : String(primeraConsulta)}
              onChange={(_, valor) => onPrimeraConsulta(valor === 'true')}>
              <FormControlLabel value="true" control={<Radio />} label="Sí" />
              <FormControlLabel value="false" control={<Radio />} label="No" />
            </RadioGroup>
          </FormControl>
        )}
        {confirmado && <>
          <Button fullWidth variant="contained" size="large" onClick={() => navigate('/mis-turnos')}>Ver mis turnos</Button>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", marginTop: 2 }}>Te llevaremos a Mis turnos en un momento…</Typography>
          <Box aria-hidden="true" sx={estilos.barraProgreso}>
            <Box sx={estilos.avanceProgreso} />
          </Box>
        </>}
      </DialogContent>
      {!confirmado && <DialogActions sx={estilos.acciones}>
        <Button disabled={reservando} onClick={onCancelar}>Cancelar</Button>
        <Button
          variant="contained"
          disabled={reservando || cargandoObrasSociales || especialidadId === '' || obraSocialId === '' || primeraConsulta === null}
          onClick={onConfirmar}
          startIcon={reservando ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {reservando ? 'Reservando…' : 'Confirmar'}
        </Button>
      </DialogActions>}
    </Dialog>
  );
}
