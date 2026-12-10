import { Box, Container, Typography } from '@mui/material';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';

export default function TrabajaConNosotros() {
  return (
    <Container maxWidth="sm" sx={{ paddingY: 4 }}>
      <EncabezadoPagina>
        <Typography component="h1" variant="h4">Trabaja con nosotros</Typography>
      </EncabezadoPagina>
      <Box
        component="img"
        src="/images/trabaja-con-nosotros.webp"
        alt="Un gato blanco con la boca abierta y una mano amarilla que te señala."
        width={1254}
        height={1254}
        sx={{ display: 'block', width: '100%', height: 'auto', borderRadius: 2 }}
      />
    </Container>
  );
}
