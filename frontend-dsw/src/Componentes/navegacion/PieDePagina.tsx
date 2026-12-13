import { Box, Container, Link, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Link as RouterLink } from 'react-router-dom';
import { estiloIconoMarca } from '../../tema';

const enlaces = [
  { texto: 'Doctores', destino: '/doctores' },
  { texto: 'Sobre nosotros', destino: '/sobre-nosotros' },
  { texto: 'Contacto', destino: '/contacto' },
  { texto: 'Privacidad', destino: '/privacidad' },
  { texto: 'Trabaja con nosotros', destino: '/trabaja-con-nosotros' },
];

const monumento = 'Monumento Nacional a la Bandera';
const direccion = 'Santa Fe 581, Rosario';
const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${monumento}, ${direccion}, Argentina`)}`;

const estiloEnlace = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 0.75,
  minHeight: 44,
  '&:focus-visible': { outlineColor: 'currentColor' },
};

export default function PieDePagina() {
  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: 'primary.main',
        color: 'primary.contrastText',
        borderTop: 1,
        borderColor: 'primary.dark',
        paddingY: { xs: 3.5, md: 5 },
        marginTop: 4,
      }}
    >
      <Container maxWidth="lg">
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1.1fr 1fr 0.9fr' },
          gap: { xs: 2.5, md: 5 },
          alignItems: 'start',
        }}>
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <AddIcon sx={estiloIconoMarca} />
              <Typography variant="h6" component="p">HOSPITAL RIPPER</Typography>
            </Stack>
            <Typography variant="body2">Sitio de demostración. Usá solo datos ficticios.</Typography>
          </Stack>
          <Box component="nav" aria-label="Enlaces del pie de página" sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: { xs: 1, sm: 2 },
          }}>
            {enlaces.map(({ texto, destino }) => (
              <Link
                key={destino}
                component={RouterLink}
                to={destino}
                state={{ desdePie: true }}
                color="inherit"
                underline="always"
                sx={estiloEnlace}
              >
                {texto}
              </Link>
            ))}
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700, marginBottom: 0.5 }}>Ubicación de referencia</Typography>
            <Typography variant="body2">{monumento}</Typography>
            <Typography variant="body2">{direccion}</Typography>
            <Link href={mapa} target="_blank" rel="noopener noreferrer" color="inherit"
              aria-label="Ver el Monumento Nacional a la Bandera en Google Maps (abre en otra pestaña)"
              sx={estiloEnlace}>
              Ver en Google Maps <OpenInNewIcon fontSize="inherit" />
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
