import { StrictMode, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useLocation, useNavigationType } from "react-router-dom";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/es";

import "./main.css";
import App from "./App.tsx";
import ResponsiveAppBar from "./Componentes/navegacion/NavBar";
import PieDePagina from './Componentes/navegacion/PieDePagina';
import { AuthProvider } from "./Contextos/AuthContext";
import { Box, CssBaseline, ThemeProvider } from '@mui/material';
import { tema } from './tema';

function ContenidoPrincipal() {
  const principal = useRef<HTMLElement>(null);
  const ubicacion = useLocation();
  const tipoNavegacion = useNavigationType();

  useLayoutEffect(() => {
    if (tipoNavegacion === 'POP' || !ubicacion.state?.desdePie) return;

    const destino = principal.current?.querySelector('h1') ?? principal.current;
    if (!destino) return;

    destino.tabIndex = -1;
    destino.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [tipoNavegacion, ubicacion]);

  return (
    <Box component="main" ref={principal} sx={{ flexGrow: 1, minWidth: 0 }}>
      <App />
    </Box>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={tema}>
      <CssBaseline />
      <BrowserRouter>
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
          <AuthProvider>
            <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
              <ResponsiveAppBar />
              <ContenidoPrincipal />
              <PieDePagina />
            </Box>
          </AuthProvider>
        </LocalizationProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
);
