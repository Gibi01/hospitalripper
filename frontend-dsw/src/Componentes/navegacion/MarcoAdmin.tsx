import { Box, Button } from '@mui/material';
import { NavLink, Outlet } from 'react-router-dom';

const secciones = [
  { ruta: '/admin/modificar', texto: 'Catálogos' },
  { ruta: '/admin/carga', texto: 'Cargar datos' },
  { ruta: '/admin/agendas', texto: 'Agendas' },
  { ruta: '/admin/usuarios', texto: 'Usuarios' },
];

const estilos = {
  marco: {
    display: { xs: 'block', lg: 'grid' },
    gridTemplateColumns: '208px minmax(0, 1fr)',
    minHeight: 'calc(100dvh - 68px)',
  },
  lateral: {
    display: 'flex',
    flexDirection: { xs: 'row', lg: 'column' },
    gap: 0.5,
    padding: { xs: 1, lg: 2 },
    backgroundColor: 'background.paper',
    borderColor: 'divider',
    borderStyle: 'solid',
    borderWidth: { xs: '0 0 1px', lg: '0 1px 0 0' },
    overflowX: 'auto',
  },
  enlace: {
    flexShrink: 0,
    justifyContent: 'flex-start',
    color: 'text.secondary',
    '&[aria-current="page"]': {
      color: 'primary.dark',
      backgroundColor: 'primary.light',
      borderLeft: '3px solid',
      borderColor: 'primary.main',
    },
  },
};

export default function MarcoAdmin() {
  return (
    <Box sx={estilos.marco}>
      <Box component="nav" aria-label="Administración" sx={estilos.lateral}>
        {secciones.map(({ ruta, texto }) => (
          <Button key={ruta} component={NavLink} to={ruta} sx={estilos.enlace}>{texto}</Button>
        ))}
      </Box>
      <Box sx={{ minWidth: 0 }}><Outlet /></Box>
    </Box>
  );
}
