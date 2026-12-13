import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { Box } from "@mui/material";
import App from "../../App";

export default function ContenidoPrincipal() {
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
