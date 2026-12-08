import EncabezadoPagina from '../Componentes/EncabezadoPagina';
// src/Paginas/doctores.tsx
// busca por nombre/apellido y filtra por especialidad al mismo tiempo
// si se llega desde Especialidades.tsx con ?especialidadId= ya viene preseleccionado
// cada tarjeta lleva al detalle del doctor donde se reserva el turno

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Container,
  Typography,
  TextField,
  MenuItem,
  Box,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Avatar,
  Button,
  Chip,
  Paper,
  Stack,
  CircularProgress,
  Alert,
  InputAdornment,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import PersonIcon from "@mui/icons-material/Person";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import type { Especialidad, Doctor } from "../Tipos/dominio";
import { getDoctores } from "../Servicios/doctoresService";
import { getEspecialidades } from "../Servicios/especialidadesService";

const PAUSA_BUSQUEDA_MS = 400;

export default function Doctores() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [nombre, setNombre] = useState(searchParams.get("nombre") ?? "");
  const [nombreAplicado, setNombreAplicado] = useState(nombre.trim());
  const [especialidadId, setEspecialidadId] = useState<number | "">(
    searchParams.get("especialidadId")
      ? Number(searchParams.get("especialidadId"))
      : ""
  );

  const [especialidades, setEspecialidades] = useState<Especialidad[]>([]);
  const [errorEspecialidades, setErrorEspecialidades] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    nombre: string; especialidadId: number | ""; doctores: Doctor[]; error?: string;
  } | null>(null);

  const resultadoVigente = resultado?.nombre === nombreAplicado && resultado.especialidadId === especialidadId ? resultado : null;
  const doctores = resultadoVigente?.doctores ?? [];
  const error = resultadoVigente?.error ?? errorEspecialidades;

  useEffect(() => {
    getEspecialidades(true)
      .then(setEspecialidades)
      .catch(() => setErrorEspecialidades("No se pudieron cargar las especialidades."));
  }, []);

  useEffect(() => {
    const temporizador = window.setTimeout(() => setNombreAplicado(nombre.trim()), PAUSA_BUSQUEDA_MS);
    return () => window.clearTimeout(temporizador);
  }, [nombre]);

  useEffect(() => {
    const solicitud = new AbortController();
    getDoctores({
      conAgenda: true,
      nombre: nombreAplicado,
      especialidadId: especialidadId === "" ? undefined : especialidadId,
    }, solicitud.signal)
      .then(doctores => {
        if (!solicitud.signal.aborted) setResultado({ nombre: nombreAplicado, especialidadId, doctores });
      })
      .catch(() => {
        if (!solicitud.signal.aborted) setResultado({
          nombre: nombreAplicado, especialidadId, doctores: [], error: "No se pudo obtener el listado de doctores.",
        });
      });
    return () => solicitud.abort();
  }, [nombreAplicado, especialidadId]);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (nombreAplicado) params.nombre = nombreAplicado;
    if (especialidadId !== "") params.especialidadId = String(especialidadId);
    if (new URLSearchParams(params).toString() !== searchParams.toString()) {
      setSearchParams(params, { replace: true });
    }
  }, [nombreAplicado, especialidadId, searchParams, setSearchParams]);

  const tituloEspecialidad = useMemo(() => {
    if (especialidadId === "") return null;
    return especialidades.find((e) => e.idEspecialidad === especialidadId)?.descripcionEsp;
  }, [especialidadId, especialidades]);

  const irAlDetalle = (matricula: number) => navigate(`/doctores/${matricula}`);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, mb: 4 }}>
        <EncabezadoPagina><Typography variant="h4" component="h1" gutterBottom>
          Doctores
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          {tituloEspecialidad
            ? `Mostrando doctores de ${tituloEspecialidad}`
            : "Buscá un doctor por nombre o apellido, o filtrá por especialidad."}
        </Typography></EncabezadoPagina>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          fullWidth
          label="Buscar por nombre o apellido"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          select
          fullWidth
          label="Especialidad"
          value={especialidadId}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          onChange={(e) =>
            setEspecialidadId(e.target.value === "" ? "" : Number(e.target.value))
          }
          sx={{ minWidth: { sm: 220 } }}
        >
          <MenuItem value="">Todas las especialidades</MenuItem>
          {especialidades.map((esp) => (
            <MenuItem key={esp.idEspecialidad} value={esp.idEspecialidad}>
              {esp.descripcionEsp}
            </MenuItem>
          ))}
        </TextField>
        </Stack>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!resultadoVigente ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : doctores.length === 0 ? (
        <Alert severity="info">No se encontraron doctores con ese criterio.</Alert>
      ) : (
        <Stack spacing={2}>
          {doctores.map((doc) => (
            <Card key={doc.matricula} variant="outlined" sx={{ display: { sm: "flex" }, alignItems: "center" }}>
              <CardActionArea onClick={() => irAlDetalle(doc.matricula)} sx={{ flex: "1 1 0", minWidth: 0 }}>
                <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Avatar src={doc.foto ?? undefined} alt={`${doc.nombre} ${doc.apellido}`} sx={{ bgcolor: "primary.main", width: 64, height: 64 }}>
                    <PersonIcon />
                  </Avatar>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="h6" component="div">
                       Dr./Dra. {doc.nombre} {doc.apellido}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Matrícula {doc.matricula}
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap" }}>
                      {doc.especialidades?.map((esp) => (
                        <Chip
                          key={esp.idEspecialidad}
                          label={esp.descripcionEsp}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ mb: 1 }}
                        />
                      ))}
                    </Stack>
                    {doc.descripcion && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, overflowWrap: "anywhere" }}>
                        {doc.descripcion}
                      </Typography>
                    )}
                  </Box>
                </CardContent>
              </CardActionArea>
              <CardActions sx={{ px: 2, pt: { xs: 0, sm: 1 }, flexShrink: 0 }}>
                <Button
                  variant="contained"
                  sx={{ width: { xs: '100%', sm: 'auto' }, ml: { sm: 'auto' } }}
                  size="small"
                  startIcon={<EventAvailableIcon />}
                  onClick={() => irAlDetalle(doc.matricula)}
                >
                  Reservar turno
                </Button>
              </CardActions>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}
