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
import type { MotivoCancelacion } from "../../Tipos/dominio";
import { getMotivosCancelacion, actualizarMotivoCancelacion, eliminarMotivoCancelacion } from "../../Servicios/motivoCancelacionService";

export default function EditarMotivosCancelacion() {
  const [motivos, setMotivos] = useState<MotivoCancelacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editando, setEditando] = useState<MotivoCancelacion | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [borrando, setBorrando] = useState<MotivoCancelacion | null>(null);
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);

  const cargarMotivosCancelacion = () => {
    setLoading(true);
    getMotivosCancelacion()
      .then(setMotivos)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "No se pudieron cargar los motivos.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarMotivosCancelacion();
  }, []);

  const abrirEdicionMotivoCancelacion = (motivo: MotivoCancelacion) => {
    setEditando(motivo);
    setDescripcion(motivo.descripcion);
    setErrorForm(null);
  };

  const guardarCambiosMotivoCancelacion = async () => {
    if (!editando) return;
    setGuardando(true);
    setErrorForm(null);
    try {
      await actualizarMotivoCancelacion(editando.id, { descripcion });
      setEditando(null);
      cargarMotivosCancelacion();
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : "No se pudo actualizar.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacionMotivoCancelacion = async () => {
    if (!borrando) return;
    setErrorBorrar(null);
    try {
      await eliminarMotivoCancelacion(borrando.id);
      setBorrando(null);
      cargarMotivosCancelacion();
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
  if (motivos.length === 0) return <Alert severity="info">No hay motivos de cancelación cargados.</Alert>;

  return (
    <>
      <List>
        {motivos.map((motivo) => (
          <ListItem
            key={motivo.id}
            secondaryAction={
              <Stack direction="row" spacing={1}>
                <IconButton edge="end" onClick={() => abrirEdicionMotivoCancelacion(motivo)}>
                  <EditIcon />
                </IconButton>
                <IconButton
                  edge="end"
                  color="error"
                  onClick={() => {
                    setBorrando(motivo);
                    setErrorBorrar(null);
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            }
          >
            <ListItemText primary={motivo.descripcion} secondary={`Id ${motivo.id}`} />
          </ListItem>
        ))}
      </List>

      <Dialog open={editando !== null} onClose={() => setEditando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Editar motivo de cancelación</DialogTitle>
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
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditando(null)}>Cancelar</Button>
          <Button variant="contained" onClick={guardarCambiosMotivoCancelacion} disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={borrando !== null} onClose={() => setBorrando(null)}>
        <DialogTitle>Eliminar motivo de cancelación</DialogTitle>
        <DialogContent>
          {errorBorrar && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorBorrar}
            </Alert>
          )}
          <Typography>¿Seguro que querés eliminar "{borrando?.descripcion}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBorrando(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmarEliminacionMotivoCancelacion}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
