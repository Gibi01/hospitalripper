import { useEffect, useState } from "react";
import {
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Stack,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SelectorIconoEspecialidad from '../../Componentes/SelectorIconoEspecialidad';
import IconoEspecialidad from '../../Componentes/IconoEspecialidad';
import DeleteIcon from "@mui/icons-material/Delete";
import type { Especialidad } from "../../Tipos/dominio";
import { getEspecialidades, actualizarEspecialidad, eliminarEspecialidad } from "../../Servicios/especialidadesService";

export default function EditarEspecialidades() {
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editando, setEditando] = useState<Especialidad | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [icono, setIcono] = useState('medicina');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [borrando, setBorrando] = useState<Especialidad | null>(null);
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);

  const cargarEspecialidades = () => {
    setLoading(true);
    getEspecialidades()
      .then(setEspecialidades)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "No se pudieron cargar las especialidades.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarEspecialidades();
  }, []);

  const abrirEdicionEspecialidad = (esp: Especialidad) => {
    setEditando(esp);
    setDescripcion(esp.descripcionEsp);
    setIcono(esp.icono || 'medicina');
    setErrorForm(null);
  };

  const guardarCambiosEspecialidad = async () => {
    if (!editando) return;
    setGuardando(true);
    setErrorForm(null);
    try {
      await actualizarEspecialidad(editando.idEspecialidad, { descripcionEsp: descripcion, icono });
      setEditando(null);
      cargarEspecialidades();
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : "No se pudo actualizar.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacionEspecialidad = async () => {
    if (!borrando) return;
    setErrorBorrar(null);
    try {
      await eliminarEspecialidad(borrando.idEspecialidad);
      setBorrando(null);
      cargarEspecialidades();
    } catch (err) {
      setErrorBorrar(err instanceof Error ? err.message : "No se pudo eliminar.");
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (error) return <Alert severity="error">{error}</Alert>;
  if (especialidades.length === 0) return <Alert severity="info">No hay especialidades cargadas.</Alert>;

  return (
    <>
      <List>
        {especialidades.map((esp) => (
          <ListItem
            key={esp.idEspecialidad}
            secondaryAction={
              <Stack direction="row" spacing={1}>
                <IconButton aria-label={`Editar ${esp.descripcionEsp}`} edge="end" onClick={() => abrirEdicionEspecialidad(esp)}>
                  <EditIcon />
                </IconButton>
                <IconButton
                  edge="end"
                  color="error"
                  onClick={() => {
                    setBorrando(esp);
                    setErrorBorrar(null);
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            }
          >
            <Box sx={{ mr: 2 }}><IconoEspecialidad icono={esp.icono} /></Box>
            <ListItemText primary={esp.descripcionEsp} secondary={`Id ${esp.idEspecialidad}`} sx={{ pr: 8, overflowWrap: 'anywhere' }} />
          </ListItem>
        ))}
      </List>

      <Dialog open={editando !== null} onClose={() => setEditando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Editar especialidad</DialogTitle>
        <DialogContent>
          {errorForm && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorForm}
            </Alert>
          )}
          <TextField
            fullWidth
            margin="normal"
            label="Descripción"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
          <SelectorIconoEspecialidad valor={icono} onChange={setIcono} nombre={descripcion} disabled={guardando} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditando(null)}>Cancelar</Button>
          <Button variant="contained" onClick={guardarCambiosEspecialidad} disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={borrando !== null} onClose={() => setBorrando(null)}>
        <DialogTitle>Eliminar especialidad</DialogTitle>
        <DialogContent>
          {errorBorrar && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorBorrar}
            </Alert>
          )}
          <Typography>¿Seguro que querés eliminar "{borrando?.descripcionEsp}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBorrando(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmarEliminacionEspecialidad}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
