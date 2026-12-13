import { estilosAccionesCatalogo, estilosFilaCatalogo, estilosNombreCatalogo } from './estilosFilaCatalogo';
import { claveNombreCatalogo } from '../../../Utilidades/nombreCatalogo';
import { useEffect, useState } from "react";
import {
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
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
import type { MotivoCancelacion } from "../../../Tipos/dominio";
import { getMotivosCancelacion, actualizarMotivoCancelacion, eliminarMotivoCancelacion } from "../../../Servicios/catalogos/motivoCancelacionService";

const estilos = {
  estadoCarga: {
    display: "flex",
    justifyContent: "center",
    paddingY: 4,
  },
};

export default function EditarMotivosCancelacion() {
  const [busqueda, setBusqueda] = useState('');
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
      setLoading(true);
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
      setLoading(true);
      cargarMotivosCancelacion();
    } catch (err) {
      setErrorBorrar(err instanceof Error ? err.message : "No se pudo eliminar.");
    }
  };

  if (loading) {
    return (
      <Box sx={estilos.estadoCarga}>
        <CircularProgress />
      </Box>
    );
  }
  if (error) return <Alert severity="error">{error}</Alert>;
  if (motivos.length === 0) return <Alert severity="info">No hay motivos de cancelación cargados.</Alert>;

  const visibles = motivos.filter((motivo) => claveNombreCatalogo(motivo.descripcion).includes(claveNombreCatalogo(busqueda)));

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', marginBottom: 1 }}>
        <Box>
          <Typography variant="h6" component="h2">Motivos de cancelación</Typography>
          <Typography variant="body2" color="text.secondary" role="status">{visibles.length} de {motivos.length}</Typography>
        </Box>
        <TextField label="Buscar en el catálogo" size="small" value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
      </Stack>
      {!visibles.length && <Alert severity="info">No hay resultados para esa búsqueda.</Alert>}
      <List>
        {visibles.map((motivo) => (
          <ListItem
            key={motivo.id}
            sx={estilosFilaCatalogo}
          >
            <ListItemText
              primary={motivo.descripcion}
              secondary={`Id ${motivo.id}`}
              slotProps={{ primary: { sx: estilosNombreCatalogo, title: motivo.descripcion } }}
            />
              <Stack direction="row" spacing={1} sx={estilosAccionesCatalogo}>
                <Button variant="outlined" size="small" aria-label={`Editar ${motivo.descripcion}`} onClick={() => abrirEdicionMotivoCancelacion(motivo)}>
                  Editar
                </Button>
                <Button
                 
                  color="error" aria-label={`Eliminar ${motivo.descripcion}`}
                  onClick={() => {
                    setBorrando(motivo);
                    setErrorBorrar(null);
                  }}
                >
                  Eliminar
                </Button>
              </Stack>
          </ListItem>
        ))}
      </List>

      <Dialog open={editando !== null} onClose={() => setEditando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Editar motivo de cancelación</DialogTitle>
        <DialogContent>
          {errorForm && (
            <Alert severity="error" sx={{ marginBottom: 2 }}>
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
            <Alert severity="error" sx={{ marginBottom: 2 }}>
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
