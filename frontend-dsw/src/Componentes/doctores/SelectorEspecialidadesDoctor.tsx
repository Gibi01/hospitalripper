import { useId, useState } from 'react';
import { Box, Button, List, ListItem, ListItemButton, Typography } from '@mui/material';
import Check from '@mui/icons-material/Check';
import ExpandMore from '@mui/icons-material/ExpandMore';
import type { Especialidad } from '../../Tipos/dominio';

const estilos = {
  selector: {
    minHeight: 56,
    justifyContent: 'space-between',
    textAlign: 'left',
  },
  lista: {
    marginTop: 0.5,
    padding: 0.5,
    border: 1,
    borderColor: 'divider',
    borderRadius: 1,
    maxHeight: 260,
    overflow: 'auto',
  },
  opcion: {
    width: '100%',
    justifyContent: 'space-between',
    textAlign: 'left',
    gap: 1,
    minHeight: 44,
    overflowWrap: 'anywhere',
    borderRadius: 1,
    '&.Mui-selected, &.Mui-selected:hover': {
      backgroundColor: 'primary.light',
      color: 'primary.dark',
    },
  },
};

interface Props {
  opciones: Especialidad[];
  valor: number[];
  onChange: (ids: number[]) => void;
  disabled?: boolean;
}

export default function SelectorEspecialidadesDoctor({ opciones, valor, onChange, disabled }: Props) {
  const [abierto, setAbierto] = useState(false);
  const listaId = useId();
  const seleccionadas = opciones.filter(opcion => valor.includes(opcion.idEspecialidad));

  return (
    <Box sx={{ minWidth: 0 }}>
      <Button
        fullWidth variant="outlined" type="button" disabled={disabled}
        aria-expanded={abierto} aria-controls={abierto ? listaId : undefined}
        endIcon={<ExpandMore />} onClick={() => setAbierto(actual => !actual)}
        sx={estilos.selector}
      >
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography component="span" variant="body2" sx={{ display: 'block', fontWeight: 700 }}>Especialidades</Typography>
          <Typography component="span" variant="body2">
            {seleccionadas.map(opcion => opcion.descripcionEsp).join(', ') || 'Ninguna seleccionada'}
          </Typography>
        </Box>
      </Button>
      {abierto && (
        <List id={listaId} aria-label="Especialidades disponibles" dense disablePadding
          sx={estilos.lista}>
          {opciones.length === 0 && <ListItem>No hay especialidades disponibles.</ListItem>}
          {opciones.map(({ idEspecialidad, descripcionEsp }) => {
            const seleccionada = valor.includes(idEspecialidad);
            return (
              <ListItem key={idEspecialidad} disablePadding>
                <ListItemButton
                  component="button"
                  type="button"
                  disabled={disabled}
                  selected={seleccionada}
                  aria-pressed={seleccionada}
                  onClick={() => onChange(seleccionada ? valor.filter(id => id !== idEspecialidad) : [...valor, idEspecialidad])}
                  sx={estilos.opcion}
                >
                  {descripcionEsp}
                  {seleccionada && <Check color="success" fontSize="small" />}
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      )}
    </Box>
  );
}
