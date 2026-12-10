import SelectorCatalogo from '../../Componentes/administracion/SelectorCatalogo';
import AltaCatalogo from '../../Componentes/administracion/AltaCatalogo';
import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import SelectorEspecialidadesDoctor from '../../Componentes/doctores/SelectorEspecialidadesDoctor';
// pagina de admin para el alta de especialidades, doctores y agendas
// solo entra un admin (RutaAdmin)

import { useEffect, useState, type FormEvent } from "react";
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  MenuItem,
} from "@mui/material";
import type { Especialidad } from "../../Tipos/dominio";

import { getEspecialidades } from "../../Servicios/catalogos/especialidadesService";
import { crearDoctor } from "../../Servicios/doctores/doctoresService";

const estilos = {
  camposDoctor: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: { xs: 1, sm: 2 },
  },
};


export default function AdminCargaDatos() {
  const [tab, setTab] = useState(0);
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([]);

  const cargarListas = () => {
    getEspecialidades().then(setEspecialidades).catch(() => {});
  };

  useEffect(() => {
    cargarListas();
  }, []);

  return (
    <Container maxWidth="xl" sx={{ paddingY: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap' }}>
        <EncabezadoPagina>
          <Typography variant="h4" component="h1" gutterBottom>
            Cargar datos
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Alta de especialidades, doctores, agendas, obras sociales y motivos de cancelación.
          </Typography>
        </EncabezadoPagina>
        </Box>
        <SelectorCatalogo valor={tab} onChange={setTab} />
        <Box>
          {tab === 0 && <AltaCatalogo key="especialidad" tipo="especialidad" onCreado={cargarListas} />}
          {tab === 1 && <FormDoctor especialidades={especialidades} onCreado={cargarListas} />}
          {tab === 2 && <Button component={RouterLink} to="/admin/agendas" variant="contained">Abrir editor de agendas</Button>}
          {tab === 3 && <AltaCatalogo key="obraSocial" tipo="obraSocial" onCreado={cargarListas} />}
          {tab === 4 && <AltaCatalogo key="motivo" tipo="motivo" onCreado={cargarListas} />}
        </Box>
    </Container>
  );
}

function FormDoctor({
  especialidades,
  onCreado,
}: {
  especialidades: Especialidad[];
  onCreado: () => void;
}) {
  const [matricula, setMatricula] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dni, setDni] = useState("");
  const [prefijo, setPrefijo] = useState<'Dr' | 'Dra' | ''>('');
  const [especialidadIds, setEspecialidadIds] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(false);
    if (!prefijo || !matricula || !nombre.trim() || !apellido.trim() || !email.trim() || !password || !dni.trim()) {
      setError("Completá el prefijo, matrícula, nombre, apellido, correo, contraseña y DNI.");
      return;
    }
    setGuardando(true);
    try {
      await crearDoctor({
        matricula: Number(matricula),
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        email: email.trim(),
        password,
        dni: dni.trim(),
        tratamiento: prefijo,
        especialidadIds,
      });
      setMatricula("");
      setNombre("");
      setApellido("");
      setEmail("");
      setPassword("");
      setDni("");
      setPrefijo('');
      setEspecialidadIds([]);
      setOk(true);
      onCreado();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el doctor.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      {ok && (
        <Alert severity="success" sx={{ marginBottom: 2 }}>
          Doctor creado. Ya puede iniciar sesión con el email y contraseña cargados.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ marginBottom: 2 }}>
          {error}
        </Alert>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(210px, 1fr)' }, gap: 2, alignItems: 'start' }}>
        <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
          <Paper variant="outlined" sx={{ padding: 2 }}>
            <Typography variant="h6" component="h2" sx={{ marginBottom: 2 }}>Datos profesionales</Typography>
      <Box sx={estilos.camposDoctor}>
      <TextField
        fullWidth select label="Prefijo" value={prefijo}
        onChange={e => {
          const valor = e.target.value;
          setPrefijo(valor === 'Dr' || valor === 'Dra' ? valor : '');
        }}
      >
        <MenuItem value="Dr">Dr.</MenuItem>
        <MenuItem value="Dra">Dra.</MenuItem>
      </TextField>
      <TextField
        fullWidth
        type="number"
        label="Matrícula"
        value={matricula}
        onChange={(e) => setMatricula(e.target.value)}
      />
      <TextField
        fullWidth
        label="Nombre"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <TextField
        fullWidth
        label="Apellido"
        value={apellido}
        onChange={(e) => setApellido(e.target.value)}
      />
      <TextField
        fullWidth
        label="DNI"
        value={dni}
        onChange={(e) => setDni(e.target.value)}
      />
      <SelectorEspecialidadesDoctor
        opciones={especialidades}
        valor={especialidadIds}
        onChange={setEspecialidadIds}
        disabled={guardando}
      />
      </Box>
          </Paper>
          <Paper variant="outlined" sx={{ padding: 2 }}>
            <Typography variant="h6" component="h2" sx={{ marginBottom: 2 }}>Datos de acceso</Typography>
            <Box sx={{ display: 'grid', gap: 2 }}>
      <TextField
        fullWidth
        type="password"
        label="Contraseña"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <TextField
        fullWidth
        sx={{ gridColumn: '1 / -1' }}
        type="email"
        label="Email (para iniciar sesión)"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
            </Box>
          </Paper>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Button type="submit" variant="contained" disabled={guardando}>
        {guardando ? <CircularProgress size={24} color="inherit" /> : "Crear doctor"}
      </Button>
          </Box>
        </Box>
        <Alert component="aside" severity="info">
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>Después del alta</Typography>
          Para que el profesional reciba reservas, cargá sus horarios de atención.
          <Button component={RouterLink} to="/admin/agendas" sx={{ display: 'flex', marginTop: 1 }}>Ir a Gestionar agendas</Button>
        </Alert>
      </Box>
    </Box>
  );
}
