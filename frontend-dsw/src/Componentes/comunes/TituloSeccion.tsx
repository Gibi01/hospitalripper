import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

const estilos = {
  titulo: {
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
    color: 'primary.dark',
    marginBottom: 2,
  },
  icono: {
    display: 'grid',
    placeItems: 'center',
    backgroundColor: 'primary.light',
    color: 'primary.main',
    padding: 1,
    borderRadius: 1,
    flexShrink: 0,
  },
};

export default function TituloSeccion({ children, icono, id }: { children: ReactNode; icono: ReactNode; id?: string }) {
  return <Typography id={id} component="h2" variant="h6" sx={estilos.titulo}>
    <Box component="span" aria-hidden="true" sx={estilos.icono}>{icono}</Box>
    {children}
  </Typography>;
}
