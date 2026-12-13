import { Box, Container, Link, Paper, Stack, Typography } from '@mui/material';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';

const responsable = { nombre: '', domicilio: '', canalPublico: '' };

export default function Privacidad() {
  return (
    <Container maxWidth="md" sx={{ paddingY: 4 }}>
      <EncabezadoPagina>
        <Typography component="h1" variant="h4">Privacidad</Typography>
        <Typography>Cómo se usan los datos en la demo universitaria de Hospital Ripper.</Typography>
      </EncabezadoPagina>

      <Paper variant="outlined" sx={{ padding: { xs: 2, sm: 3 } }}>
        <Stack spacing={3}>
          <Box component="section" aria-labelledby="privacidad-responsable">
            <Typography id="privacidad-responsable" component="h2" variant="h6">Responsable de los datos</Typography>
            <Box component="dl" sx={{ marginY: 1, '& dt': { fontWeight: 600 }, '& dd': { margin: 0, minHeight: '1.5em' } }}>
              <Typography component="dt">Nombre o razón social</Typography>
              <Typography component="dd">{responsable.nombre}</Typography>
              <Typography component="dt">Domicilio</Typography>
              <Typography component="dd">{responsable.domicilio}</Typography>
              <Typography component="dt">Canal de contacto</Typography>
              <Typography component="dd">{responsable.canalPublico}</Typography>
            </Box>
          </Box>

          <Stack component="section" aria-labelledby="privacidad-finalidades" spacing={1}>
            <Typography id="privacidad-finalidades" component="h2" variant="h6">Qué datos se usan y para qué</Typography>
            <Typography>
              Para crear una cuenta de prueba se requieren nombre, apellido, DNI ficticio, correo y contraseña.
              Sin esos datos, no podés crear una cuenta ni reservar turnos desde ella. Usá un correo al que puedas
              acceder para probar la recuperación de contraseña.
            </Typography>
            <Typography>
              La base de la aplicación guarda el perfil y las reservas simuladas, con su horario y estado.
              Los roles autorizados de administración y el profesional asignado pueden consultar los datos del turno
              que les corresponden.
            </Typography>
            <Typography>
              En Contacto se requieren nombre, correo y mensaje para enviar y responder la consulta.
              Si falta alguno de esos campos, el mensaje no se envía. Evitá incluir datos médicos o documentos personales.
            </Typography>
          </Stack>

          <Stack component="section" aria-labelledby="privacidad-servicios" spacing={1}>
            <Typography id="privacidad-servicios" component="h2" variant="h6">Correo, sesión y métricas</Typography>
            <Typography>
              Cuando el correo está habilitado, Resend procesa el contenido y las direcciones necesarias para enviar
              avisos, recuperar contraseñas y entregar consultas al buzón del proyecto. Resend informa que almacena
              contenido y registros de entrega en Estados Unidos.
            </Typography>
            <Typography>
              La aplicación usa cookies para mantener la sesión. El sitio público utiliza Cloudflare para servir las
              páginas y medir su rendimiento. El script de métricas de Cloudflare no utiliza cookies.
            </Typography>
          </Stack>

          <Stack component="section" aria-labelledby="privacidad-derechos" spacing={1}>
            <Typography id="privacidad-derechos" component="h2" variant="h6">Tus derechos</Typography>
            <Typography>
              Podés solicitar acceso, rectificación, actualización o, cuando corresponda, la supresión de tus datos.
              La Agencia de Acceso a la Información Pública recibe reclamos relacionados con estos derechos.
            </Typography>
            <Link href="https://www.argentina.gob.ar/aaip/datospersonales/derechos">
              Derechos sobre tus datos personales y reclamos ante la AAIP
            </Link>
          </Stack>
        </Stack>
      </Paper>
    </Container>
  );
}
