import { Box, Container, Link, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { Link as RouterLink } from 'react-router-dom';
import { estiloIconoMarca } from '../../tema';

const enlaces = [
  { texto: 'Turnos por especialidad', destino: '/reserva' },
  { texto: 'Contacto', destino: '/contacto' },
  { texto: 'Trabaja con nosotros', destino: '/trabaja-con-nosotros' },
];

export default function PieDePagina() {
  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: 'primary.main',
        color: 'primary.contrastText',
        borderTop: 1,
        borderColor: 'primary.dark',
        paddingY: 2,
        marginTop: 2,
      }}
    >
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <AddIcon sx={estiloIconoMarca} />
              <Typography sx={{ fontWeight: 700 }}>HOSPITAL RIPPER</Typography>
            </Stack>
            <Typography variant="body2">Sitio de demostración. Usá solo datos ficticios.</Typography>
          </Stack>
          <Box component="nav" aria-label="Enlaces del pie de página" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
            {enlaces.map(({ texto, destino }) => (
              <Link
                key={destino}
                component={RouterLink}
                to={destino}
                state={{ desdePie: true }}
                color="inherit"
                underline="always"
                sx={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, '&:focus-visible': { outlineColor: 'currentColor' } }}
              >
                {texto}
              </Link>
            ))}
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
