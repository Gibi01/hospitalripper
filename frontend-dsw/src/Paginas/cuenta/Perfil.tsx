import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Avatar,
  Box,
  Alert,
  CircularProgress,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import { useAuth } from "../../Contextos/useAuth";
import { obtenerPerfil, actualizarPerfil } from "../../Servicios/usuarios/usuarioService";
import { getMisDatosDeDoctor } from "../../Servicios/doctores/doctoresService";
import { getEspecialidades } from "../../Servicios/catalogos/especialidadesService";
import SelectorEspecialidadesDoctor from "../../Componentes/doctores/SelectorEspecialidadesDoctor";
import type { Doctor, Especialidad, PerfilUsuario } from "../../Tipos/dominio";

const estilos = {
  pagina: {
    paddingY: 4,
  },
  paginaConAviso: {
    display: "grid",
    gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 250px)" },
    gap: 2,
    alignItems: "start",
  },
  formulario: {
    padding: { xs: 2, sm: 4 },
  },
  formularioConAviso: {
    gridColumn: 1,
    gridRow: { xs: 3, md: 2 },
  },
  avisoAgenda: {
    gridColumn: { md: 2 },
    gridRow: 2,
  },
  estadoCarga: {
    paddingY: 6,
    display: "flex",
    justifyContent: "center",
  },
  identidad: {
    marginBottom: 3,
    padding: 2,
    borderRadius: 2,
    backgroundColor: 'primary.light',
    alignItems: "center",
    flexDirection: "row",
    gap: 1.5,
  },
  avatar: {
    width: 80,
    height: 80,
  },
};

export default function Perfil() {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();

  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [perfilMedico, setPerfilMedico] = useState<{ usuarioId: number; doctor: Doctor | null } | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [idsEspecialidades, setIdsEspecialidades] = useState<number[]>([]);
  const [opcionesEspecialidades, setOpcionesEspecialidades] = useState<Especialidad[] | null>(null);
  const [errorEspecialidades, setErrorEspecialidades] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [mensajeGuardadoOk, setMensajeGuardadoOk] = useState("Perfil actualizado.");
  const [errorFoto, setErrorFoto] = useState<string | null>(null);

  const [confirmarEliminarFoto, setConfirmarEliminarFoto] = useState(false);
  const [eliminandoFoto, setEliminandoFoto] = useState(false);
  const [errorEliminarFoto, setErrorEliminarFoto] = useState<string | null>(null);

  const MAX_FOTO_BYTES = 2 * 1024 * 1024; // 2MB, va como base64 porque no hay almacenamiento de archivos
  const usuarioDoctorId = usuario?.rol === "doctor" ? usuario.id : undefined;
  const datosMedicos = usuarioDoctorId !== undefined && perfilMedico?.usuarioId === usuarioDoctorId ? perfilMedico : null;
  const mostrarAvisoAgenda = datosMedicos?.doctor?.tieneAgenda === false;

  useEffect(() => {
    if (usuarioDoctorId === undefined) return;
    let vigente = true;
    getMisDatosDeDoctor().then(doctor => {
      if (!vigente) return;
      setPerfilMedico({ usuarioId: usuarioDoctorId, doctor });
      setDescripcion(doctor.descripcion ?? "");
      setIdsEspecialidades(doctor.especialidades?.map(esp => esp.idEspecialidad) ?? []);
    }).catch(() => {
      if (vigente) setPerfilMedico({ usuarioId: usuarioDoctorId, doctor: null });
    });
    getEspecialidades().then(opciones => {
      if (vigente) setOpcionesEspecialidades(opciones);
    }).catch(() => {
      if (vigente) setErrorEspecialidades(true);
    });
    return () => { vigente = false; };
  }, [usuarioDoctorId]);

  useEffect(() => {
    if (!usuario) return;
    obtenerPerfil(usuario.id)
      .then((datos) => {
        setPerfil(datos);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "No se pudo cargar tu perfil.")
      )
      .finally(() => setLoading(false));
  }, [usuario]);

  const cambiarCampoPerfil =
    (campo: keyof PerfilUsuario) => (e: ChangeEvent<HTMLInputElement>) => {
      setPerfil((prev) => (prev ? { ...prev, [campo]: e.target.value } : prev));
    };

  const seleccionarFotoPerfil = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    evento.target.value = ""; // Permite volver a seleccionar el mismo archivo.
    if (!archivo) {
      return;
    }

    setErrorFoto(null);

    const esPng = archivo.type === "image/png" || archivo.name.toLowerCase().endsWith(".png");
    if (!esPng) {
      setErrorFoto("El archivo debe ser una imagen .png.");
      return;
    }
    if (archivo.size > MAX_FOTO_BYTES) {
      setErrorFoto("La imagen no puede pesar más de 2MB.");
      return;
    }

    const lector = new FileReader();
    lector.onload = () => {
      setPerfil((prev) => (prev ? { ...prev, foto: lector.result as string } : prev));
    };
    lector.onerror = () => setErrorFoto("No se pudo leer el archivo.");
    lector.readAsDataURL(archivo);
  };

  const pedirConfirmacionParaEliminarFoto = () => {
    setConfirmarEliminarFoto(true);
    setErrorEliminarFoto(null);
  };

  // La eliminación actualiza el perfil y el avatar en el momento.
  const confirmarEliminacionFoto = async () => {
    if (!usuario) {
      return;
    }

    if (usuarioDoctorId !== undefined) {
      setPerfil(previo => previo ? { ...previo, foto: null } : previo);
      setConfirmarEliminarFoto(false);
      return;
    }

    setEliminandoFoto(true);
    setErrorEliminarFoto(null);
    try {
      const actualizado = await actualizarPerfil(usuario.id, { foto: null });
      setPerfil(actualizado);
      actualizarUsuario({ foto: null });
      setConfirmarEliminarFoto(false);
      setMensajeGuardadoOk("Foto de perfil eliminada.");
      setGuardadoOk(true);
      setErrorGuardar(null);
    } catch (err) {
      setErrorEliminarFoto(err instanceof Error ? err.message : "No se pudo eliminar la foto.");
    } finally {
      setEliminandoFoto(false);
    }
  };

  const guardarCambiosPerfil = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!perfil || !usuario || guardando || (usuarioDoctorId !== undefined && !datosMedicos?.doctor)) {
      return;
    }

    setGuardando(true);
    setErrorGuardar(null);
    setGuardadoOk(false);
    try {
      const actualizado = await actualizarPerfil(usuario.id, {
        email: perfil.email,
        dni: perfil.dni,
        foto: perfil.foto ?? null,
        direccion: perfil.direccion,
        telefonoCelular: perfil.telefonoCelular,
        profesional: datosMedicos?.doctor ? {
          descripcion,
          especialidadIds: opcionesEspecialidades ? idsEspecialidades : undefined,
        } : undefined,
      });
      setPerfil(actualizado);
      setDescripcion(actual => actual.trim());
      actualizarUsuario({ foto: actualizado.foto ?? null });
      setMensajeGuardadoOk("Perfil actualizado.");
      setGuardadoOk(true);
    } catch (err) {
      setErrorGuardar(err instanceof Error ? err.message : "No se pudieron guardar los cambios.");
    } finally {
      setGuardando(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={estilos.estadoCarga}>
        <CircularProgress />
      </Container>
    );
  }

  if (error || !perfil) {
    return (
      <Container maxWidth="sm" sx={{ paddingY: 4 }}>
        <Alert severity="error">{error ?? "No se encontró tu perfil."}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth={mostrarAvisoAgenda ? "md" : "sm"} sx={[estilos.pagina, mostrarAvisoAgenda && estilos.paginaConAviso]}>
      <Box component="header" sx={{ gridColumn: '1 / -1', marginBottom: 2 }}>
        <Typography variant="h4" component="h1">Mi perfil</Typography>
        <Typography color="text.secondary">Consultá y actualizá tus datos.</Typography>
      </Box>
      <Paper variant="outlined" sx={[estilos.formulario, mostrarAvisoAgenda && estilos.formularioConAviso]}>
        <Stack spacing={1} sx={estilos.identidad}>
          <Avatar src={perfil.foto || "/Avatar_default.jpg"} sx={estilos.avatar} />
          <Typography variant="h5" component="h2">
            {perfil.nombre} {perfil.apellido}
          </Typography>
        </Stack>

        <Box component="form" onSubmit={guardarCambiosPerfil} noValidate>
          <Box sx={{ marginBottom: 3 }}>
            <Typography variant="body2" sx={{ marginBottom: 1 }}>
              Foto de perfil
            </Typography>
            {errorFoto && (
              <Alert severity="error" sx={{ marginBottom: 1 }}>
                {errorFoto}
              </Alert>
            )}
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Button variant="outlined" component="label">
                Elegir archivo
                <input type="file" accept=".png,image/png" hidden onChange={seleccionarFotoPerfil} />
              </Button>
              {perfil.foto && (
                <Button color="error" onClick={pedirConfirmacionParaEliminarFoto}>
                  Quitar foto
                </Button>
              )}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", marginTop: 0.5 }}>
              El archivo debe ser .png. Si no cargás una foto válida, se muestra un avatar por
              defecto.
            </Typography>
          </Box>
          {guardadoOk && <Alert severity="success" sx={{ marginBottom: 2 }}>{mensajeGuardadoOk}</Alert>}
          {errorGuardar && <Alert severity="error" sx={{ marginBottom: 2 }}>{errorGuardar}</Alert>}

          <Typography variant="h6" component="h2" sx={{ marginBottom: { xs: 2, sm: '0.35em' } }}>
            Datos de contacto
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
            <TextField
              fullWidth
              type="email"
              label="Email"
              value={perfil.email}
              onChange={cambiarCampoPerfil("email")}
              sx={{ gridColumn: '1 / -1' }}
            />
            <TextField fullWidth label="DNI" value={perfil.dni ?? ""} onChange={cambiarCampoPerfil("dni")} />
            <TextField fullWidth label="Teléfono celular" value={perfil.telefonoCelular ?? ""} onChange={cambiarCampoPerfil("telefonoCelular")} />
            <TextField
              fullWidth
              label="Domicilio"
              value={perfil.direccion ?? ""}
              onChange={cambiarCampoPerfil("direccion")}
              sx={{ gridColumn: '1 / -1' }}
            />
          </Box>

          {datosMedicos?.doctor && (
            <Stack component="section" spacing={2} sx={{ marginTop: 2, borderTop: 1, borderColor: 'divider', paddingTop: 2 }}>
              <Typography variant="h6" component="h2">Información profesional</Typography>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Descripción"
                helperText={`${descripcion.length}/500 caracteres · Se muestra en tu ficha de Doctores.`}
                value={descripcion}
                onChange={evento => setDescripcion(evento.target.value)}
                disabled={guardando}
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
              <SelectorEspecialidadesDoctor
                opciones={opcionesEspecialidades ?? datosMedicos.doctor.especialidades ?? []}
                valor={idsEspecialidades}
                onChange={setIdsEspecialidades}
                disabled={!opcionesEspecialidades || guardando}
              />
              {errorEspecialidades && <Alert severity="error">No se pudo cargar el catálogo de especialidades.</Alert>}
            </Stack>
          )}
          {datosMedicos && !datosMedicos.doctor && <Alert sx={{ marginTop: 2 }} severity="error">No se pudo cargar el perfil profesional.</Alert>}

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            sx={{ marginTop: 3 }}
            disabled={guardando || (usuarioDoctorId !== undefined && !datosMedicos?.doctor)}
          >
            {guardando ? <CircularProgress size={24} color="inherit" /> : "Guardar cambios"}
          </Button>

          <Button
            variant="outlined"
            size="large"
            fullWidth
            sx={{ marginTop: 2 }}
            startIcon={<HistoryIcon />}
            onClick={() => navigate("/mis-turnos")}
          >
            Ver histórico de turnos
          </Button>
        </Box>
      </Paper>
      {mostrarAvisoAgenda && (
        <Alert component="aside" severity="warning" sx={estilos.avisoAgenda}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Todavía no tenés una agenda</Typography>
          <Typography variant="body2">Agregá un horario para aparecer en el catálogo de doctores y recibir reservas.</Typography>
          <Button component={RouterLink} to="/mi-agenda" color="inherit" size="small" sx={{ paddingX: 0 }}>Ir a Mi agenda</Button>
        </Alert>
      )}

      <Dialog
        open={confirmarEliminarFoto}
        onClose={() => (!eliminandoFoto ? setConfirmarEliminarFoto(false) : undefined)}
      >
        <DialogTitle>Eliminar foto de perfil</DialogTitle>
        <DialogContent>
          {errorEliminarFoto && (
            <Alert severity="error" sx={{ marginBottom: 2 }}>
              {errorEliminarFoto}
            </Alert>
          )}
          <Typography>¿Seguro que querés eliminar tu foto de perfil?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmarEliminarFoto(false)} disabled={eliminandoFoto}>
            Cancelar
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={confirmarEliminacionFoto}
            disabled={eliminandoFoto}
          >
            {eliminandoFoto ? <CircularProgress size={20} color="inherit" /> : "Confirmar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
