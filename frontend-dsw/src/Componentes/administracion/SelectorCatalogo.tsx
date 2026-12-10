import { MenuItem, Tab, Tabs, TextField, useMediaQuery, useTheme } from '@mui/material';

const catalogos = ['Especialidad', 'Doctor', 'Agenda', 'Obra social', 'Motivo de cancelación'];

export default function SelectorCatalogo({ valor, onChange }: { valor: number; onChange: (valor: number) => void }) {
  const esMovil = useMediaQuery(useTheme().breakpoints.down('sm'));

  if (esMovil) {
    return (
      <TextField
        select
        fullWidth
        label="Tipo de dato"
        value={valor}
        onChange={evento => onChange(Number(evento.target.value))}
        sx={{ marginBottom: 2 }}
      >
        {catalogos.map((texto, i) => <MenuItem key={texto} value={i}>{texto}</MenuItem>)}
      </TextField>
    );
  }

  return (
    <Tabs
      value={valor}
      onChange={(_, nuevo: number) => onChange(nuevo)}
      variant="scrollable"
      aria-label="Tipo de dato"
      sx={{ marginBottom: 2 }}
    >
      {catalogos.map(texto => <Tab key={texto} label={texto} />)}
    </Tabs>
  );
}
