import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Container,
  Button,
  Typography,
  Grid,
  Card,
  CardActionArea,
  CardContent,
  Box,
  Paper,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import IconoEspecialidad from '../../Componentes/especialidades/IconoEspecialidad';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import type { Especialidad } from "../../Tipos/dominio";
import { getEspecialidades } from "../../Servicios/catalogos/especialidadesService";
import { interaccionEspecialidad } from "../../tema";

const estilos = {
  estadoCarga: {
    display: "flex",
    justifyContent: "center",
    paddingY: 6,
  },
  enlaceEspecialidad: {
    ...interaccionEspecialidad,
    "&.Mui-focusVisible": {
      outline: "3px solid",
      outlineColor: "info.main",
      outlineOffset: -3,
    },
  },
  contenidoTarjeta: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
  nombreEspecialidad: {
    fontWeight: 600,
    flex: 1,
    overflowWrap: 'anywhere',
  },
};

export default function Especialidades() {
  const navigate = useNavigate();
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const normalizar = (texto: string) => texto.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const especialidadesVisibles = especialidades.filter((esp) =>
    normalizar(esp.descripcionEsp).includes(normalizar(busqueda))
  );

  useEffect(() => {
    getEspecialidades(true)
      .then(setEspecialidades)
      .catch(() => setError("No se pudieron cargar las especialidades."))
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = (esp: Especialidad) => {
    navigate(`/especialidades/${esp.idEspecialidad}/turnos`);
  };

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: 2, md: 4 } }}>
        <EncabezadoPagina><Typography variant="h4" component="h1" gutterBottom>
          Especialidades
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Elegí una especialidad para ver los turnos disponibles.
        </Typography></EncabezadoPagina>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 260px' }, gap: 2, alignItems: 'start' }}>
        <Box sx={{ minWidth: 0 }}>
        <TextField
          fullWidth
          label="Buscar especialidad por nombre"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          sx={{ marginBottom: 2, backgroundColor: "background.paper" }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
        />

      {error && (
        <Alert severity="error" sx={{ marginBottom: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={estilos.estadoCarga}>
          <CircularProgress />
        </Box>
      ) : especialidadesVisibles.length === 0 && !error ? (
        <Alert severity="info">
          {busqueda.trim() ? "No se encontraron especialidades con ese nombre." : "No hay especialidades disponibles."}
        </Alert>
      ) : (
        <Grid container spacing={2}>
          {especialidadesVisibles.map((esp) => (
            <Grid size={{ xs: 12, sm: 6 }} key={esp.idEspecialidad}>
              <Card variant="outlined" sx={{ borderColor: "divider" }}>
                <CardActionArea
                  aria-label={esp.descripcionEsp}
                  onClick={() => handleSelect(esp)}
                  sx={estilos.enlaceEspecialidad}
                >
                  <CardContent sx={estilos.contenidoTarjeta}>
                    <IconoEspecialidad icono={esp.icono} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={estilos.nombreEspecialidad}>{esp.descripcionEsp}</Typography>
                      <Typography variant="body2" color="text.secondary">Ver turnos</Typography>
                    </Box>
                    <ChevronRightIcon color="primary" />
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
        </Box>
        <Paper component="aside" variant="outlined" sx={{ padding: 2 }}>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>¿Ya sabés con quién atenderte?</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ marginY: 1 }}>Buscá al profesional por su nombre.</Typography>
          <Button variant="outlined" component={RouterLink} to="/doctores">Ver doctores</Button>
        </Paper>
      </Box>
    </Container>
  );
}
