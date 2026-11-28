import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../Componentes/EncabezadoPagina';
import { useState } from "react";
import {
  Container,
  Paper,
  Typography,
  Tabs,
  Tab,
  Box,
  Button,
} from "@mui/material";
import EditarEspecialidades from "./adminModificarDatos/EditarEspecialidades";
import EditarDoctores from "./adminModificarDatos/EditarDoctores";
import EditarObrasSociales from "./adminModificarDatos/EditarObrasSociales";
import EditarMotivosCancelacion from "./adminModificarDatos/EditarMotivosCancelacion";

export default function AdminModificarDatos() {
  const [pestanaActiva, setPestanaActiva] = useState(0);

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper variant="outlined">
        <Box sx={{ p: 3, pb: 0 }}>
          <EncabezadoPagina>
            <Typography variant="h4" component="h1" gutterBottom>
              Modificar datos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Editá o eliminá especialidades, doctores, agendas, obras sociales y motivos de
              cancelación ya cargados.
            </Typography>
          </EncabezadoPagina>
        </Box>
        <Tabs value={pestanaActiva} onChange={(_, pestana) => setPestanaActiva(pestana)} variant="scrollable" sx={{ mt: 2 }}>
          <Tab label="Especialidad" />
          <Tab label="Doctor" />
          <Tab label="Agenda" />
          <Tab label="Obra social" />
          <Tab label="Motivo de cancelación" />
        </Tabs>
        <Box sx={{ p: 2 }}>
          {pestanaActiva === 0 && <EditarEspecialidades />}
          {pestanaActiva === 1 && <EditarDoctores />}
          {pestanaActiva === 2 && (
            <Button component={RouterLink} to="/admin/agendas" variant="contained">
              Abrir editor de agendas
            </Button>
          )}
          {pestanaActiva === 3 && <EditarObrasSociales />}
          {pestanaActiva === 4 && <EditarMotivosCancelacion />}
        </Box>
      </Paper>
    </Container>
  );
}
