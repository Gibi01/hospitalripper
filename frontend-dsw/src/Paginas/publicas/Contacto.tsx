import { Alert, Button, Container, Paper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';

export default function Contacto() {
  return (
    <Container maxWidth="md" sx={{ paddingY: 4 }}>
      <EncabezadoPagina>
        <Typography component="h1" variant="h4">Contacto</Typography>
      </EncabezadoPagina>
      <Paper variant="outlined" sx={{ padding: { xs: 2, sm: 3 } }}>
        <Alert severity="info">El formulario de contacto está pausado.</Alert>
        <Button component={RouterLink} to="/reserva" variant="outlined" sx={{ marginTop: 2 }}>
          Reservar un turno
        </Button>
      </Paper>
    </Container>
  );
}
