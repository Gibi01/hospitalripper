import SelectorCatalogo from '../../Componentes/administracion/SelectorCatalogo';
import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import { useState } from "react";
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
} from "@mui/material";
import EditarEspecialidades from "./catalogos/EditarEspecialidades";
import EditarDoctores from "./catalogos/EditarDoctores";
import EditarObrasSociales from "./catalogos/EditarObrasSociales";
import EditarMotivosCancelacion from "./catalogos/EditarMotivosCancelacion";

export default function AdminModificarDatos() {
  const [pestanaActiva, setPestanaActiva] = useState(0);

  return (
    <Container maxWidth="xl" sx={{ paddingY: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'start',
            flexWrap: 'wrap',
            marginBottom: { xs: 2, sm: 0 },
          }}
        >
          <EncabezadoPagina>
            <Typography variant="h4" component="h1" gutterBottom>
              Modificar datos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Editá o eliminá especialidades, doctores, agendas, obras sociales y motivos de
              cancelación ya cargados.
            </Typography>
          </EncabezadoPagina>
          <Button component={RouterLink} to="/admin/carga" variant="contained">Cargar datos</Button>
        </Box>
        <SelectorCatalogo valor={pestanaActiva} onChange={setPestanaActiva} />
        <Paper variant="outlined" sx={{ padding: { xs: 1.5, sm: 2 } }}>
          {pestanaActiva === 0 && <EditarEspecialidades />}
          {pestanaActiva === 1 && <EditarDoctores />}
          {pestanaActiva === 2 && (
            <Button component={RouterLink} to="/admin/agendas" variant="contained">
              Abrir editor de agendas
            </Button>
          )}
          {pestanaActiva === 3 && <EditarObrasSociales />}
          {pestanaActiva === 4 && <EditarMotivosCancelacion />}
        </Paper>
    </Container>
  );
}
