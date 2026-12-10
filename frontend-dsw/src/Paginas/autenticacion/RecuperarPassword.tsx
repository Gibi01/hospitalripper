import { Alert, Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import MarcoAcceso from '../../Componentes/navegacion/MarcoAcceso';

export default function RecuperarPassword() {
  return (
    <MarcoAcceso>
      <EncabezadoPagina>
        <Typography variant="h4" component="h1">Recuperar contraseña</Typography>
      </EncabezadoPagina>
      <Stack spacing={2}>
        <Alert severity="info">La recuperación por correo no está disponible en este momento.</Alert>
        <Link component={RouterLink} to="/login">Volver a iniciar sesión</Link>
      </Stack>
    </MarcoAcceso>
  );
}
