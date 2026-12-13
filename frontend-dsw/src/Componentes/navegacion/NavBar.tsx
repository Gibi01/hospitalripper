import * as React from 'react';
import { Link as RouterLink, NavLink, useLocation, useNavigate } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Menu from '@mui/material/Menu';
import MenuIcon from '@mui/icons-material/Menu';
import Container from '@mui/material/Container';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import AddIcon from '@mui/icons-material/Add';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { useAuth } from '../../Contextos/useAuth';
import type { UsuarioSesion } from '../../Tipos/dominio';
import { estiloIconoMarca } from '../../tema';

const estilos = {
  barra: {
    minHeight: { xs: 64, lg: 68 },
    display: { xs: 'flex', lg: 'grid' },
    gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
    gap: 1,
    alignItems: 'center',
  },
  marcaEscritorio: {
    display: { xs: 'none', lg: 'flex' },
    alignItems: 'center',
    gap: 1,
    justifySelf: 'start',
    fontSize: '1.25rem',
    fontFamily: 'inherit',
    fontWeight: 700,
    letterSpacing: '.06em',
    '@media (max-width: 1439px)': {
      fontSize: '0.9375rem',
      letterSpacing: '.0875rem',
    },
    color: 'inherit',
    textDecoration: 'none',
  },
  columnaIzquierda: {
    width: 44,
    flexShrink: 0,
    display: { xs: 'flex', lg: 'none' },
    justifyContent: 'center',
  },
  marcaMovil: {
    display: { xs: 'flex', lg: 'none' },
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0.5,
    flexGrow: 1,
    minWidth: 0,
    fontSize: { xs: '0.875rem', sm: '1.125rem' },
    fontFamily: 'inherit',
    fontWeight: 700,
    letterSpacing: '.02em',
    color: 'inherit',
    textDecoration: 'none',
  },
  columnaCuenta: {
    width: 44,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    justifySelf: 'end',
  },
};

interface PaginaSimple {
  text: string;
  path: string;
}

interface PaginaConSubmenu {
  text: string;
  submenu: PaginaSimple[];
}

type PaginaNav = PaginaSimple | PaginaConSubmenu;

function esSubmenu(pagina: PaginaNav): pagina is PaginaConSubmenu {
  return "submenu" in pagina;
}

// el doctor tiene turnos propios como paciente y turnos que atiende, por eso "Mis turnos"
// es un submenu con las dos vistas. "Mi agenda" (sus horarios) va aparte. para los demas
// roles "Mis turnos" es un link directo nomas
function construirPaginas(usuario: UsuarioSesion | null): PaginaNav[] {
  const base: PaginaNav[] = [
    { text: "Inicio", path: "/" },
    { text: "Doctores", path: "/doctores" },
    { text: "Sobre nosotros", path: "/sobre-nosotros" },
  ];

  if (usuario?.rol === "doctor") {
    return [
      ...base,
      {
        text: "Mis turnos",
        submenu: [
          { text: "Mis turnos", path: "/mis-turnos" },
          { text: "Turnos con pacientes", path: "/mis-turnos/atender" },
        ],
      },
      { text: "Mi agenda", path: "/mi-agenda" },
    ];
  }

  if (usuario?.rol === "admin") {
    return [
      ...base,
      { text: "Mis turnos", path: "/mis-turnos" },
      {
        text: "Administración",
        submenu: [
          { text: "Cargar datos", path: "/admin/carga" },
          { text: "Modificar datos", path: "/admin/modificar" },
          { text: "Gestionar agendas", path: "/admin/agendas" },
          { text: "Ver usuarios", path: "/admin/usuarios" },
        ],
      },
    ];
  }

  return [...base, { text: "Mis turnos", path: "/mis-turnos" }];
}

const opcionesInvitado = [
  { text: "Iniciar sesión", path: "/login" },
  { text: "Registrarme", path: "/registro" },
];

const hoverBarra = {
  '@media (hover: hover)': {
    '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.12)' },
  },
};

function NavSubmenu({
  pagina,
  onNavigate,
}: {
  pagina: PaginaConSubmenu;
  onNavigate: (path: string) => void;
}) {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  return (
    <>
      <Button
        onClick={(e) => setAnchorEl(e.currentTarget)}
        endIcon={<ArrowDropDownIcon />}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchorEl)}
      >
        {pagina.text}
      </Button>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        {pagina.submenu.map((opcion) => (
          <MenuItem
            key={opcion.path}
            onClick={() => {
              setAnchorEl(null);
              onNavigate(opcion.path);
            }}
          >
            {opcion.text}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function ResponsiveAppBar() {

  const navigate = useNavigate();
  const { usuario, estaAutenticado, cerrarSesion } = useAuth();
  const { pathname } = useLocation();
  const enAdministracion = usuario?.rol === 'admin' && pathname.startsWith('/admin/');
  const pages: PaginaNav[] = enAdministracion
    ? [{ text: 'Volver al sitio', path: '/' }]
    : construirPaginas(usuario);

  // estado de los menus (nav y usuario)
  const [anchorElNav, setAnchorElNav] = React.useState<null | HTMLElement>(null);
  const [anchorElUser, setAnchorElUser] = React.useState<null | HTMLElement>(null);

  const handleOpenNavMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElNav(event.currentTarget);
  };
  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElUser(event.currentTarget);
  };

  const handleCloseNavMenu = () => {
    setAnchorElNav(null);
  };

  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };

  const handleNavigateTo = (path: string) => {
    navigate(path);
    handleCloseNavMenu();
    handleCloseUserMenu();
  };

  const handleCerrarSesion = async () => {
    try {
      await cerrarSesion();
      handleCloseUserMenu();
      navigate("/");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'No se pudo cerrar la sesión');
    }
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: 'primary.main',
        color: 'primary.contrastText',
        borderBottom: 1,
        borderColor: 'primary.dark',
        '& :focus-visible, & .Mui-focusVisible': { outlineColor: 'primary.contrastText' },
      }}
    >
      <Container maxWidth="xl" >
        <Toolbar disableGutters sx={estilos.barra}>
          <Typography
            variant="h6"
            noWrap
            component={RouterLink}
            to="/"
            sx={estilos.marcaEscritorio}
          >
            <AddIcon sx={estiloIconoMarca} />
            HOSPITAL RIPPER
          </Typography>
            
          <Box sx={estilos.columnaIzquierda} >
            <IconButton
              size="large"
              aria-label="Abrir menú de navegación"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleOpenNavMenu}
              color="inherit"
              sx={hoverBarra}
            >
              <MenuIcon />
            </IconButton>
            <Menu
              id="menu-appbar"
              anchorEl={anchorElNav}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'left',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'left',
              }}
              open={Boolean(anchorElNav)}
              onClose={handleCloseNavMenu}
              sx={{ display: { xs: 'block', lg: 'none' } }}
            >
              {pages.flatMap((page) =>
                esSubmenu(page)
                  ? page.submenu.map((opcion) => (
                      <MenuItem key={opcion.path} onClick={() => handleNavigateTo(opcion.path)}>
                        <Typography sx={{ textAlign: 'center' }}>{opcion.text}</Typography>
                      </MenuItem>
                    ))
                  : [
                      <MenuItem key={page.text} onClick={() => handleNavigateTo(page.path)}>
                        <Typography sx={{ textAlign: 'center' }}>{page.text}</Typography>
                      </MenuItem>,
                    ]
              )}
            </Menu>
          </Box>
          <Typography
            variant="h5"
            noWrap
            component={RouterLink}
            to="/"
            sx={estilos.marcaMovil}
          >
            <AddIcon sx={estiloIconoMarca} />
            HOSPITAL RIPPER
          </Typography>
          <Box component="nav" aria-label="Navegación principal" sx={{
            display: { xs: 'none', lg: 'flex' },
            alignItems: 'center',
            '& > .MuiButton-root': {
              color: 'inherit',
              fontSize: '1rem',
              minHeight: 52,
              paddingX: 1.25,
              whiteSpace: 'nowrap',
              ...hoverBarra,
              '&[aria-current="page"]': { borderBottom: '2px solid', borderColor: 'secondary.main', borderRadius: 0 },
            },
          }}>
            {pages.map((page) =>
              esSubmenu(page) ? (
                <NavSubmenu key={page.text} pagina={page} onNavigate={handleNavigateTo} />
              ) : (
                <Button
                  key={page.text}
                  component={NavLink}
                  end={page.path === "/"}
                  to={page.path}
                  onClick={handleCloseNavMenu}
                >
                  {page.text}
                </Button>
              )
            )}
          </Box>
          <Box sx={estilos.columnaCuenta}>
            <Tooltip title={estaAutenticado ? `${usuario!.nombre} ${usuario!.apellido}` : "Iniciar sesión"}>
              <IconButton onClick={handleOpenUserMenu} sx={{ padding: 0, ...hoverBarra }}>
                <Avatar
                  alt={estaAutenticado ? `${usuario!.nombre} ${usuario!.apellido}` : "Invitado"}
                  src={estaAutenticado ? usuario!.foto || "/Avatar_default.jpg" : undefined}
                />
              </IconButton>
            </Tooltip>
            <Menu
              sx={{ marginTop: '45px' }}
              id="menu-usuario"
              anchorEl={anchorElUser}
              anchorOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              open={Boolean(anchorElUser)}
              onClose={handleCloseUserMenu}
            >
              {estaAutenticado
                ? [
                    <MenuItem key="mi-perfil" onClick={() => handleNavigateTo('/perfil')}>
                      <Typography sx={{ textAlign: 'center' }}>Mi Perfil</Typography>
                    </MenuItem>,
                    <MenuItem key="cerrar-sesion" onClick={handleCerrarSesion}>
                      <Typography sx={{ textAlign: 'center' }}>Cerrar sesión</Typography>
                    </MenuItem>,
                  ]
                : opcionesInvitado.map((opcion) => (
                    <MenuItem key={opcion.text} onClick={() => handleNavigateTo(opcion.path)}>
                      <Typography sx={{ textAlign: 'center' }}>{opcion.text}</Typography>
                    </MenuItem>
                  ))}
            </Menu>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
export default ResponsiveAppBar;
