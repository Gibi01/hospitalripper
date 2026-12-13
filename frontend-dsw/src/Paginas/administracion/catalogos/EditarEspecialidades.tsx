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
import SelectorIconoEspecialidad from '../../../Componentes/administracion/SelectorIconoEspecialidad';
import IconoEspecialidad from '../../../Componentes/especialidades/IconoEspecialidad';
import type { Especialidad } from "../../../Tipos/dominio";
import { getEspecialidades, actualizarEspecialidad, eliminarEspecialidad } from "../../../Servicios/catalogos/especialidadesService";

const estilos = {
  estadoCarga: {
    display: "flex",
    justifyContent: "center",
    paddingY: 4,
  },
};

export default function EditarEspecialidades() {
  const [busqueda, setBusqueda] = useState('');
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
      setLoading(true);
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
      setLoading(true);
      cargarEspecialidades();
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
  if (especialidades.length === 0) return <Alert severity="info">No hay especialidades cargadas.</Alert>;

  const visibles = especialidades.filter((esp) => claveNombreCatalogo(esp.descripcionEsp).includes(claveNombreCatalogo(busqueda)));

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', marginBottom: 1 }}>
        <Box>
          <Typography variant="h6" component="h2">Especialidades</Typography>
          <Typography variant="body2" color="text.secondary" role="status">{visibles.length} de {especialidades.length}</Typography>
        </Box>
        <TextField label="Buscar en el catálogo" size="small" value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
      </Stack>
      {!visibles.length && <Alert severity="info">No hay resultados para esa búsqueda.</Alert>}
      <List>
        {visibles.map((esp) => (
          <ListItem
            key={esp.idEspecialidad}
            sx={estilosFilaCatalogo}
          >
            <Box sx={{
              marginRight: { xs: 0, sm: 2 },
              flexShrink: 0,
              '& > span': { width: { xs: 28, sm: 36 }, height: { xs: 28, sm: 36 } },
            }}>
              <IconoEspecialidad icono={esp.icono} />
            </Box>
            <ListItemText
              primary={esp.descripcionEsp}
              secondary={`Id ${esp.idEspecialidad}`}
              slotProps={{ primary: { sx: estilosNombreCatalogo, title: esp.descripcionEsp } }}
            />
              <Stack direction="row" spacing={1} sx={estilosAccionesCatalogo}>
                <Button
                  aria-label={`Editar ${esp.descripcionEsp}`}
                 
                  onClick={() => abrirEdicionEspecialidad(esp)}
                >
                  Editar
                </Button>
                <Button
                 
                  color="error" aria-label={`Eliminar ${esp.descripcionEsp}`}
                  onClick={() => {
                    setBorrando(esp);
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
        <DialogTitle>Editar especialidad</DialogTitle>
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
            <Alert severity="error" sx={{ marginBottom: 2 }}>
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
