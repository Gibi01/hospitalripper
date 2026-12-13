import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
// busca por nombre/apellido y filtra por especialidad al mismo tiempo
// El filtro se conserva en la URL.
// cada tarjeta lleva al detalle del doctor donde se reserva el turno

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Container,
  Button,
  Typography,
  TextField,
  MenuItem,
  Box,
  Paper,
  Stack,
  CircularProgress,
  Alert,
  InputAdornment,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import type { Especialidad, Doctor } from "../../Tipos/dominio";
import { getDoctores } from "../../Servicios/doctores/doctoresService";
import { getEspecialidades } from "../../Servicios/catalogos/especialidadesService";

import TarjetaDoctorCatalogo from '../../Componentes/doctores/TarjetaDoctorCatalogo';

const estilos = {
  estadoCarga: {
    display: "flex",
    justifyContent: "center",
    paddingY: 6,
  },
};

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

  const irAlDetalle = (matricula: number) => navigate(`/doctores/${matricula}${especialidadId === "" ? "" : `?especialidadId=${especialidadId}`}`);

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: 2, md: 4 } }}>
        <EncabezadoPagina><Typography variant="h4" component="h1" gutterBottom>
          Doctores
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ marginBottom: 3 }}>
          {tituloEspecialidad
            ? `Mostrando doctores de ${tituloEspecialidad}`
            : "Buscá un doctor por nombre o apellido, o filtrá por especialidad."}
        </Typography></EncabezadoPagina>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '250px minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
        <Paper component="section" aria-labelledby="filtros-doctores" variant="outlined" sx={{ padding: 2 }}>
        <Stack spacing={2}>
        <Typography component="h2" variant="subtitle1" id="filtros-doctores" sx={{ fontWeight: 700 }}>Filtrar doctores</Typography>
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
          value={tituloEspecialidad ? especialidadId : ''}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          onChange={(e) =>
            setEspecialidadId(e.target.value === "" ? "" : Number(e.target.value))
          }
        >
          <MenuItem value="">Todas las especialidades</MenuItem>
          {especialidades.map((esp) => (
            <MenuItem key={esp.idEspecialidad} value={esp.idEspecialidad}>
              {esp.descripcionEsp}
            </MenuItem>
          ))}
        </TextField>
        {(nombre || especialidadId !== '') && (
          <Button onClick={() => { setNombre(''); setNombreAplicado(''); setEspecialidadId(''); }}>Limpiar filtros</Button>
        )}
        </Stack>
        </Paper>
      <Box component="section" aria-label="Resultados de doctores" sx={{ minWidth: 0 }}>
      {resultadoVigente && !resultadoVigente.error && (
        <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 1 }} role="status">
          {doctores.length} {doctores.length === 1 ? 'profesional disponible' : 'profesionales disponibles'}
        </Typography>
      )}

      {error && (
        <Alert severity="error" sx={{ marginBottom: 2 }}>
          {error}
        </Alert>
      )}

      {!resultadoVigente ? (
        <Box sx={estilos.estadoCarga}>
          <CircularProgress />
        </Box>
      ) : doctores.length === 0 ? (
        <Alert severity="info">No se encontraron doctores con ese criterio.</Alert>
      ) : (
        <Stack spacing={2}>
          {doctores.map((doc) => (
            <TarjetaDoctorCatalogo
              key={doc.matricula}
              doctor={doc}
              onReservar={() => irAlDetalle(doc.matricula)}
            />
          ))}
        </Stack>
      )}
      </Box>
      </Box>
    </Container>
  );
}
