import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/es";

import "./main.css";
import ContenidoPrincipal from "./Componentes/navegacion/ContenidoPrincipal";
import ResponsiveAppBar from "./Componentes/navegacion/NavBar";
import PieDePagina from './Componentes/navegacion/PieDePagina';
import { AuthProvider } from "./Contextos/AuthContext";
import { Box, CssBaseline, ThemeProvider } from '@mui/material';
import { tema } from './tema';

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
