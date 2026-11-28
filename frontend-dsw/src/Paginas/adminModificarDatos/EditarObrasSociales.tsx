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
import DeleteIcon from "@mui/icons-material/Delete";
import type { ObraSocial } from "../../Tipos/dominio";
import { getObrasSociales, actualizarObraSocial, eliminarObraSocial } from "../../Servicios/obraSocialService";

export default function EditarObrasSociales() {
  const [obrasSociales, setObrasSociales] = useState<ObraSocial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editando, setEditando] = useState<ObraSocial | null>(null);
  const [nombre, setNombre] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [borrando, setBorrando] = useState<ObraSocial | null>(null);
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);

  const cargarObrasSociales = () => {
    setLoading(true);
    getObrasSociales()
      .then(setObrasSociales)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "No se pudieron cargar las obras sociales.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarObrasSociales();
  }, []);

  const abrirEdicionObraSocial = (os: ObraSocial) => {
    setEditando(os);
    setNombre(os.nombre);
    setErrorForm(null);
  };

  const guardarCambiosObraSocial = async () => {
    if (!editando) return;
    setGuardando(true);
    setErrorForm(null);
    try {
      await actualizarObraSocial(editando.id, { nombre });
      setEditando(null);
      cargarObrasSociales();
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : "No se pudo actualizar.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacionObraSocial = async () => {
    if (!borrando) return;
    setErrorBorrar(null);
    try {
      await eliminarObraSocial(borrando.id);
      setBorrando(null);
      cargarObrasSociales();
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
  if (obrasSociales.length === 0) return <Alert severity="info">No hay obras sociales cargadas.</Alert>;

  return (
    <>
      <List>
        {obrasSociales.map((os) => (
          <ListItem
            key={os.id}
            secondaryAction={
              <Stack direction="row" spacing={1}>
                <IconButton edge="end" onClick={() => abrirEdicionObraSocial(os)}>
                  <EditIcon />
                </IconButton>
                <IconButton
                  edge="end"
                  color="error"
                  onClick={() => {
                    setBorrando(os);
                    setErrorBorrar(null);
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            }
          >
            <ListItemText primary={os.nombre} secondary={`Id ${os.id}`} />
          </ListItem>
        ))}
      </List>

      <Dialog open={editando !== null} onClose={() => setEditando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Editar obra social</DialogTitle>
        <DialogContent>
          {errorForm && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorForm}
            </Alert>
          )}
          <TextField
            fullWidth
            margin="normal"
            label="Nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditando(null)}>Cancelar</Button>
          <Button variant="contained" onClick={guardarCambiosObraSocial} disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={borrando !== null} onClose={() => setBorrando(null)}>
        <DialogTitle>Eliminar obra social</DialogTitle>
        <DialogContent>
          {errorBorrar && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorBorrar}
            </Alert>
          )}
          <Typography>¿Seguro que querés eliminar "{borrando?.nombre}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBorrando(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmarEliminacionObraSocial}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
