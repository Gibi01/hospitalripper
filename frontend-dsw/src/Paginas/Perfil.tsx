// src/Paginas/Perfil.tsx
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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
import { useAuth } from "../Contextos/AuthContext";
import { obtenerPerfil, actualizarPerfil } from "../Servicios/usuarioService";
import { actualizarMiDescripcion, getMisDatosDeDoctor } from "../Servicios/doctoresService";
import type { PerfilUsuario } from "../Tipos/dominio";

function FormularioDescripcionDoctor() {
  const [descripcion, setDescripcion] = useState<string | null>(null);
  const [guardandoDescripcion, setGuardandoDescripcion] = useState(false);
  const [estadoDescripcion, setEstadoDescripcion] = useState<{ error: boolean; mensaje: string } | null>(null);

  useEffect(() => {
    let vigente = true;
    getMisDatosDeDoctor()
      .then(datos => { if (vigente) setDescripcion(datos.descripcion ?? ""); })
      .catch(() => {
        if (vigente) setEstadoDescripcion({ error: true, mensaje: "No se pudo cargar la descripción." });
      });
    return () => { vigente = false; };
  }, []);

  const guardarDescripcion = async (evento: FormEvent) => {
    evento.preventDefault();
    if (descripcion === null || guardandoDescripcion) return;
    setGuardandoDescripcion(true);
    setEstadoDescripcion(null);
    try {
      setDescripcion(await actualizarMiDescripcion(descripcion) ?? "");
      setEstadoDescripcion({ error: false, mensaje: "Descripción guardada." });
    } catch (err) {
      setEstadoDescripcion({ error: true, mensaje: err instanceof Error ? err.message : "No se pudo guardar la descripción." });
    } finally {
      setGuardandoDescripcion(false);
    }
  };

  return (
    <Box component="form" onSubmit={guardarDescripcion} sx={{ mt: 3 }}>
      <TextField
        fullWidth
        multiline
        minRows={3}
        label="Descripción"
        helperText="Se muestra en tu ficha de Doctores. Máximo 500 caracteres."
        value={descripcion ?? ""}
        onChange={e => setDescripcion(e.target.value)}
        disabled={descripcion === null || guardandoDescripcion}
        slotProps={{ htmlInput: { maxLength: 500 } }}
      />
      {estadoDescripcion && <Alert sx={{ mt: 1 }} severity={estadoDescripcion.error ? "error" : "success"}>{estadoDescripcion.mensaje}</Alert>}
      <Button type="submit" variant="contained" sx={{ mt: 2 }} disabled={descripcion === null || guardandoDescripcion}>
        Guardar descripción
      </Button>
    </Box>
  );
}

export default function Perfil() {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();

  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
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
    if (!perfil || !usuario) {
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
      });
      setPerfil(actualizado);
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
      <Container maxWidth="sm" sx={{ py: 6, display: "flex", justifyContent: "center" }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error || !perfil) {
    return (
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Alert severity="error">{error ?? "No se encontró tu perfil."}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 4 } }}>
        <Stack spacing={1} sx={{ mb: 3, p: 2, borderRadius: 2, bgcolor: 'primary.light', alignItems: "center" }}>
          <Avatar src={perfil.foto || "/Avatar_default.jpg"} sx={{ width: 80, height: 80 }} />
          <Typography variant="h5" component="h1">
            {perfil.nombre} {perfil.apellido}
          </Typography>
        </Stack>

        {guardadoOk && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {mensajeGuardadoOk}
          </Alert>
        )}
        {errorGuardar && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorGuardar}
          </Alert>
        )}

        <Box component="form" onSubmit={guardarCambiosPerfil} noValidate>
          <TextField
            fullWidth
            margin="normal"
            type="email"
            label="Email"
            value={perfil.email}
            onChange={cambiarCampoPerfil("email")}
          />
          <Box sx={{ mt: 2, mb: 1 }}>
            <Typography variant="body2" sx={{ mb: 1 }}>
              Foto de perfil
            </Typography>
            {errorFoto && (
              <Alert severity="error" sx={{ mb: 1 }}>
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
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
              El archivo debe ser .png. Si no cargás una foto válida, se muestra un avatar por
              defecto.
            </Typography>
          </Box>
          <TextField
            fullWidth
            margin="normal"
            label="DNI"
            value={perfil.dni ?? ""}
            onChange={cambiarCampoPerfil("dni")}
          />
          <TextField
            fullWidth
            margin="normal"
            label="Domicilio"
            value={perfil.direccion ?? ""}
            onChange={cambiarCampoPerfil("direccion")}
          />
          <TextField
            fullWidth
            margin="normal"
            label="Teléfono celular"
            value={perfil.telefonoCelular ?? ""}
            onChange={cambiarCampoPerfil("telefonoCelular")}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            sx={{ mt: 3 }}
            disabled={guardando}
          >
            {guardando ? <CircularProgress size={24} color="inherit" /> : "Guardar cambios"}
          </Button>

          <Button
            variant="outlined"
            size="large"
            fullWidth
            sx={{ mt: 2 }}
            startIcon={<HistoryIcon />}
            onClick={() => navigate("/mis-turnos")}
          >
            Ver histórico de turnos
          </Button>
        </Box>
        {usuario?.rol === "doctor" && <FormularioDescripcionDoctor key={usuario.id} />}
      </Paper>

      <Dialog
        open={confirmarEliminarFoto}
        onClose={() => (!eliminandoFoto ? setConfirmarEliminarFoto(false) : undefined)}
      >
        <DialogTitle>Eliminar foto de perfil</DialogTitle>
        <DialogContent>
          {errorEliminarFoto && (
            <Alert severity="error" sx={{ mb: 2 }}>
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
