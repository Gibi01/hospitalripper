import { Box, Button, Container, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';

export default function PaginaNoEncontrada() {
  return (
    <Container maxWidth="sm" sx={{ paddingY: 5 }}>
      <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
        <EncabezadoPagina>
          <Typography component="h1" variant="h4">404 · Página no encontrada</Typography>
          <Typography>Revisá la dirección o volvé al inicio para seguir navegando.</Typography>
          <Typography> Ah, y que no se repita.</Typography>
        </EncabezadoPagina>
        <Box
          component="img"
          src="/images/AmongUsTwerk.gif"
          alt=""
          width={600}
          height={338}
          sx={{
            width: '100%',
            maxWidth: 360,
            height: 'auto',
            '@media (prefers-reduced-motion: reduce)': { display: 'none' },
          }}
        />
        <Button component={RouterLink} to="/" variant="contained">Volver al inicio</Button>
      </Stack>
    </Container>
  );
}
