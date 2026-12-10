import type { ReactNode } from 'react';
import { Box, Container, Paper, Typography } from '@mui/material';

const estilos = {
  panel: {
    display: 'grid',
    gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 0.85fr) minmax(0, 1fr)' },
    overflow: 'hidden',
    borderRadius: 2,
  },
  introduccion: {
    display: { xs: 'none', md: 'grid' },
    alignContent: 'center',
    gap: 2,
    padding: 4,
    backgroundColor: 'primary.light',
  },
  formulario: {
    minWidth: 0,
    padding: { xs: 2.5, sm: 4 },
  },
};

export default function MarcoAcceso({ children }: { children: ReactNode }) {
  return (
    <Container maxWidth="md" sx={{ paddingY: { xs: 3, md: 6 } }}>
      <Paper variant="outlined" sx={estilos.panel}>
        <Box component="aside" sx={estilos.introduccion}>
          <Typography variant="h5" component="p" sx={{ color: 'primary.dark' }}>Tu cuenta de Hospital Ripper</Typography>
          <Typography color="text.secondary">Reservá y consultá tus turnos. También podés actualizar tus datos de contacto.</Typography>
        </Box>
        <Box sx={estilos.formulario}>{children}</Box>
      </Paper>
    </Container>
  );
}
