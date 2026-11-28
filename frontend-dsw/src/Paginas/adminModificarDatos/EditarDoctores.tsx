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
  MenuItem,
  Stack,
  Chip,
  Switch,
  FormControlLabel,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import type { Doctor, Especialidad } from "../../Tipos/dominio";
import { getEspecialidades } from "../../Servicios/especialidadesService";
import { getDoctores, actualizarDoctor, darDeBajaDoctor } from "../../Servicios/doctoresService";

export default function EditarDoctores() {
  const [doctores, setDoctores] = useState<Doctor[]>([]);
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editando, setEditando] = useState<Doctor | null>(null);
  const [especialidadIds, setEspecialidadIds] = useState<number[]>([]);
  const [activo, setActivo] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const [dandoBaja, setDandoBaja] = useState<Doctor | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);

  const cargarDoctores = () => {
    setLoading(true);
    // siendo admin, getDoctores tambien trae los dados de baja
    Promise.all([getDoctores(), getEspecialidades()])
      .then(([docs, esps]) => {
        setDoctores(docs);
        setEspecialidades(esps);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "No se pudieron cargar los doctores."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarDoctores();
  }, []);

  const abrirEdicionDoctor = (doc: Doctor) => {
    setEditando(doc);
    setEspecialidadIds(doc.especialidades?.map((e) => e.idEspecialidad) ?? []);
    setActivo(doc.activo ?? true);
    setErrorForm(null);
  };

  const guardarCambiosDoctor = async () => {
    if (!editando) return;
    setGuardando(true);
    setErrorForm(null);
    try {
      await actualizarDoctor(editando.matricula, { especialidadIds, activo });
      setEditando(null);
      cargarDoctores();
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : "No se pudo actualizar.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarBajaDoctor = async () => {
    if (!dandoBaja) return;
    setErrorBaja(null);
    try {
      await darDeBajaDoctor(dandoBaja.matricula);
      setDandoBaja(null);
      cargarDoctores();
    } catch (err) {
      setErrorBaja(err instanceof Error ? err.message : "No se pudo dar de baja.");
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
  if (doctores.length === 0) return <Alert severity="info">No hay doctores cargados.</Alert>;

  return (
    <>
      <List>
        {doctores.map((doc) => (
          <ListItem
            key={doc.matricula}
            secondaryAction={
              <Stack direction="row" spacing={1}>
                <IconButton edge="end" onClick={() => abrirEdicionDoctor(doc)}>
                  <EditIcon />
                </IconButton>
                {doc.activo !== false && (
                  <IconButton
                    edge="end"
                    color="error"
                    onClick={() => {
                      setDandoBaja(doc);
                      setErrorBaja(null);
                    }}
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
              </Stack>
            }
          >
            <ListItemText
              primary={
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <span>Dr./Dra. {doc.nombre} {doc.apellido}</span>
                  {doc.activo === false && <Chip size="small" color="default" label="Dado de baja" />}
                </Stack>
              }
              secondary={`Matrícula ${doc.matricula} — ${
                doc.especialidades?.map((e) => e.descripcionEsp).join(", ") || "sin especialidad"
              }`}
            />
          </ListItem>
        ))}
      </List>

      <Dialog open={editando !== null} onClose={() => setEditando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Editar doctor</DialogTitle>
        <DialogContent>
          {errorForm && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorForm}
            </Alert>
          )}
          {editando && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Dr./Dra. {editando.nombre} {editando.apellido} — matrícula {editando.matricula}
            </Typography>
          )}
          <TextField
            fullWidth
            select
            margin="normal"
            label="Especialidades"
            slotProps={{ select: { multiple: true } }}
            value={especialidadIds}
            onChange={(e) => setEspecialidadIds(e.target.value as unknown as number[])}
          >
            {especialidades.map((esp) => (
              <MenuItem key={esp.idEspecialidad} value={esp.idEspecialidad}>
                {esp.descripcionEsp}
              </MenuItem>
            ))}
          </TextField>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={<Switch checked={activo} onChange={(e) => setActivo(e.target.checked)} />}
            label={activo ? "Activo" : "Dado de baja"}
          />
          {!activo && editando?.activo !== false && <Alert severity="warning">Al guardar, se cancelarán sus turnos futuros pendientes y se encolarán los correos a los pacientes. Reactivarlo no recupera esas reservas.</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditando(null)}>Cancelar</Button>
          <Button variant="contained" onClick={guardarCambiosDoctor} disabled={guardando}>
            {guardando ? <CircularProgress size={20} color="inherit" /> : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={dandoBaja !== null} onClose={() => setDandoBaja(null)}>
        <DialogTitle>Dar de baja al doctor</DialogTitle>
        <DialogContent>
          {errorBaja && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorBaja}
            </Alert>
          )}
          <Typography>
            ¿Seguro que querés dar de baja a {dandoBaja?.nombre} {dandoBaja?.apellido}? Se cancelarán sus turnos futuros pendientes y se notificará por correo a los pacientes.
            Se conservará el historial. Reactivarlo después no reactivará los turnos cancelados.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDandoBaja(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={confirmarBajaDoctor}>
            Dar de baja
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
