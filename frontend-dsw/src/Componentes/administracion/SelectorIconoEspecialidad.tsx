import { Box, FormControl, FormLabel, Radio, RadioGroup, FormControlLabel, Stack, Typography, TextField } from '@mui/material';
import { useState } from 'react';
import IconoEspecialidad from '../especialidades/IconoEspecialidad';
import { iconosEspecialidad } from '../../iconosEspecialidad';

const estilos = {
  listaIconos: {
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
    gap: 1,
    marginTop: 1,
    maxHeight: 320,
    overflowY: 'auto',
    padding: 0.5,
  },
  valorSeleccionado: {
    display: 'flex',
    alignItems: 'center',
    gap: 2,
    padding: 2,
    marginTop: 0.5,
    border: 1,
    borderColor: 'divider',
    borderRadius: 2,
  },
};

export default function SelectorIconoEspecialidad({ valor, onChange, nombre, disabled = false }: {
  valor: string; onChange: (icono: string) => void; nombre: string; disabled?: boolean;
}) {
  const [busqueda, setBusqueda] = useState('');
  const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const opciones = iconosEspecialidad.filter(opcion => normalizar(opcion.nombre).includes(normalizar(busqueda)));
  return <FormControl component="fieldset" disabled={disabled} fullWidth sx={{ marginTop: 2 }}>
    <FormLabel component="legend">Icono de la especialidad</FormLabel>
    <TextField
      label="Buscar icono por especialidad"
      value={busqueda}
      onChange={e => setBusqueda(e.target.value)}
      disabled={disabled}
      size="small"
      sx={{ marginTop: 2}}
    />
    <Typography variant="caption" role="status" sx={{ marginTop: 1 }}>{opciones.length} iconos disponibles</Typography>
    <RadioGroup aria-label="Icono de la especialidad" value={valor} onChange={e => onChange(e.target.value)}
      sx={estilos.listaIconos}>
      {opciones.map(({ id, nombre: etiqueta }) => <FormControlLabel
        key={id}
        value={id}
        control={<Radio size="small" />}
        label={<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconoEspecialidad icono={id} /><Typography variant="body2">{etiqueta}</Typography>
        </Stack>}
        sx={{
          margin: 0,
          padding: 0.5,
          border: 1,
          borderColor: valor === id ? 'primary.main' : 'divider',
          borderRadius: 1,
          backgroundColor: valor === id ? 'primary.light' : 'background.paper',
        }}
      />)}
    </RadioGroup>
    {opciones.length === 0 && <Typography variant="body2">No hay coincidencias. Probá con otra especialidad.</Typography>}
    <Typography variant="caption" sx={{ marginTop: 2, color: 'text.secondary' }}>Vista previa</Typography>
    <Box sx={estilos.valorSeleccionado}>
      <IconoEspecialidad icono={valor} /><Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{nombre.trim() || 'Nueva especialidad'}</Typography>
    </Box>
  </FormControl>;
}
