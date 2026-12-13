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
import type { ObraSocial } from "../../../Tipos/dominio";
import { getObrasSociales, actualizarObraSocial, eliminarObraSocial } from "../../../Servicios/catalogos/obraSocialService";

const estilos = {
  estadoCarga: {
    display: "flex",
    justifyContent: "center",
    paddingY: 4,
  },
};

export default function EditarObrasSociales() {
  const [busqueda, setBusqueda] = useState('');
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
      setLoading(true);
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
      setLoading(true);
      cargarObrasSociales();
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
  if (obrasSociales.length === 0) return <Alert severity="info">No hay obras sociales cargadas.</Alert>;

  const visibles = obrasSociales.filter((os) => claveNombreCatalogo(os.nombre).includes(claveNombreCatalogo(busqueda)));

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', marginBottom: 1 }}>
        <Box>
          <Typography variant="h6" component="h2">Obras sociales</Typography>
          <Typography variant="body2" color="text.secondary" role="status">{visibles.length} de {obrasSociales.length}</Typography>
        </Box>
        <TextField label="Buscar en el catálogo" size="small" value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
      </Stack>
      {!visibles.length && <Alert severity="info">No hay resultados para esa búsqueda.</Alert>}
      <List>
        {visibles.map((os) => (
          <ListItem
            key={os.id}
            sx={estilosFilaCatalogo}
          >
            <ListItemText
              primary={os.nombre}
              secondary={`Id ${os.id}`}
              slotProps={{ primary: { sx: estilosNombreCatalogo, title: os.nombre } }}
            />
              <Stack direction="row" spacing={1} sx={estilosAccionesCatalogo}>
                <Button variant="outlined" size="small" aria-label={`Editar ${os.nombre}`} onClick={() => abrirEdicionObraSocial(os)}>
                  Editar
                </Button>
                <Button
                 
                  color="error" aria-label={`Eliminar ${os.nombre}`}
                  onClick={() => {
                    setBorrando(os);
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
        <DialogTitle>Editar obra social</DialogTitle>
        <DialogContent>
          {errorForm && (
            <Alert severity="error" sx={{ marginBottom: 2 }}>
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
            <Alert severity="error" sx={{ marginBottom: 2 }}>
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
