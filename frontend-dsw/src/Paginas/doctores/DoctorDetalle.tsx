import HorariosPorFranja from '../../Componentes/turnos/reserva/HorariosPorFranja';
// pagina de detalle del doctor: info + horarios disponibles de la fecha elegida
// se hace click en un horario, se confirma y listo, se reserva el turno
// ver la agenda es publico, para reservar hay que estar logueado

import { useEffect, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Container,
  Typography,
  Box,
  Paper,
  Avatar,
  Chip,
  Stack,
  Link,
  CircularProgress,
  Alert,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import { nombreProfesional, type Doctor, type ObraSocial } from '../../Tipos/dominio';
import { getDoctor } from "../../Servicios/doctores/doctoresService";
import {
  getDisponibilidadDoctor,
  getDisponibilidadMesDoctor,
} from "../../Servicios/turnos/turnosService";
import { getObrasSociales } from "../../Servicios/catalogos/obraSocialService";
import { useAuth } from "../../Contextos/useAuth";

import ConfirmacionTurno from "../../Componentes/turnos/reserva/ConfirmacionTurno";
import { useConfirmarReserva } from "../../Componentes/turnos/reserva/useConfirmarReserva";
import CalendarioTurnos from "../../Componentes/turnos/calendario/CalendarioTurnos";
import { guardarReservaPendiente, leerReservaPendiente, borrarReservaPendiente } from '../../Servicios/turnos/reservaPendiente';

const estilos = {
  estadoCargaDoctor: {
    paddingY: 6,
    display: "flex",
    justifyContent: "center",
  },
  avatar: {
    backgroundColor: "primary.main",
    width: 56,
    height: 56,
  },
  encabezado: {
    marginBottom: 2,
    '& h1': {
      color: 'text.primary',
      marginTop: 1,
      marginBottom: 0.5,
    },
  },
  contenido: {
    display: 'grid',
    gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(220px, 260px)' },
    gap: { xs: 1.5, lg: 2.5 },
    alignItems: 'start',
  },
  profesional: {
    gridColumn: { lg: 2 },
    gridRow: { lg: 1 },
    padding: { xs: 1.5, sm: 2 },
  },
  reserva: {
    gridColumn: 1,
    gridRow: { lg: 1 },
    padding: { xs: 1.5, sm: 2.5 },
  },
  grillaReserva: {
    display: "grid",
    gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(224px, 316px) minmax(0, 1fr)" },
    columnGap: 2,
    rowGap: 1.5,
  },
  columnaHorarios: {
    minWidth: 0,
    borderStyle: "solid",
    borderWidth: { xs: "1px 0 0", sm: "0 0 0 1px" },
    borderColor: "divider",
    paddingTop: { xs: 1.5, sm: 0 },
    paddingLeft: { sm: 2 },
  },
  tituloPaso: {
    fontWeight: 700,
    marginBottom: 0.5,
  },
  estadoCargaHorarios: {
    display: "flex",
    justifyContent: "center",
    paddingY: 4,
  },
};

function hoyISO(): string {
  const hoy = new Date();
  const offsetMs = hoy.getTimezoneOffset() * 60000;
  return new Date(hoy.getTime() - offsetMs).toISOString().slice(0, 10);
}

export default function DoctorDetalle() {
  const { matricula } = useParams<{ matricula: string }>();
  const matriculaNum = Number(matricula);
  const navigate = useNavigate();
  const location = useLocation();
  const { estaAutenticado } = useAuth();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [errorDoctor, setErrorDoctor] = useState<string | null>(null);

  const [fecha, setFecha] = useState(() => leerReservaPendiente(location.pathname)?.fecha ?? hoyISO());
  const [fechasConTurnos, setFechasConTurnos] = useState<Set<string>>(new Set());
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [errorSlots, setErrorSlots] = useState<string | null>(null);

  const [obrasSociales, setObrasSociales] = useState<ObraSocial[]>([]);
  const [obraSocialId, setObraSocialId] = useState<number | "sin-obra-social" | "">("");
  const [cargandoObrasSociales, setCargandoObrasSociales] = useState(true);

  const filtroEspecialidad = Number(new URLSearchParams(location.search).get('especialidadId')) || "";
  const [especialidadElegida, setEspecialidadElegida] = useState<number | "">(filtroEspecialidad);
  const [primeraConsulta, setPrimeraConsulta] = useState<boolean | null>(null);
  const especialidades = doctor?.especialidades ?? [];
  const especialidadId = especialidades.length === 1 ? especialidades[0].idEspecialidad
    : especialidades.some(e => e.idEspecialidad === especialidadElegida) ? especialidadElegida : "";

  const [slotElegido, setSlotElegido] = useState<string | null>(null);
  const {
    confirmarReserva,
    confirmado,
    errorReserva,
    limpiarErrorReserva,
    reservando,
  } = useConfirmarReserva();

  useEffect(() => {
    if (!matricula) return;
    let cancelado = false;
    async function cargarDoctor() {
      if (cancelado) return;
      setLoadingDoctor(true);
      setErrorDoctor(null);
      try {
        const perfil = await getDoctor(matriculaNum);
        if (!cancelado) setDoctor(perfil);
      } catch (err) {
        if (!cancelado) setErrorDoctor(err instanceof Error ? err.message : "No se pudo cargar el doctor.");
      } finally {
        if (!cancelado) setLoadingDoctor(false);
      }
    }
    void Promise.resolve().then(cargarDoctor);
    return () => { cancelado = true; };
  }, [matricula, matriculaNum]);

  useEffect(() => {
    if (!matricula) return;
    let cancelado = false;
    async function cargarHorarios() {
      if (cancelado) return;
      setLoadingSlots(true);
      setErrorSlots(null);
      try {
        const disponibles = await getDisponibilidadDoctor(matriculaNum, fecha);
        if (cancelado) return;
        setSlots(disponibles);
        const pendiente = leerReservaPendiente(location.pathname);
        if (!estaAutenticado || !pendiente || pendiente.fecha !== fecha) return;
        if (pendiente.doctorId === matriculaNum && Date.parse(pendiente.horario) > Date.now()
          && disponibles.includes(pendiente.horario)) {
          setSlotElegido(pendiente.horario);
          setObraSocialId(pendiente.obraSocialId);
        } else {
          borrarReservaPendiente();
          setErrorSlots('El horario que elegiste ya no está disponible. Elegí otro horario.');
        }
      } catch (err) {
        if (!cancelado) setErrorSlots(err instanceof Error ? err.message : "No se pudo obtener la disponibilidad.");
      } finally {
        if (!cancelado) setLoadingSlots(false);
      }
    }
    void Promise.resolve().then(cargarHorarios);
    return () => { cancelado = true; };
  }, [matricula, matriculaNum, fecha, estaAutenticado, location.pathname]);

  useEffect(() => {
    let cancelado = false;
    getObrasSociales()
      .then((obras) => { if (!cancelado) setObrasSociales(obras); })
      .catch(() => { if (!cancelado) setObrasSociales([]); })
      .finally(() => { if (!cancelado) setCargandoObrasSociales(false); });
    return () => { cancelado = true; };
  }, []);

  const cargarMesDisponible = (anio: number, mes: number) => {
    if (!matricula) return;
    getDisponibilidadMesDoctor(matriculaNum, anio, mes)
      .then((fechas) => setFechasConTurnos(new Set(fechas)))
      .catch(() => {});
  };

  const elegirSlot = (slot: string) => {
    guardarReservaPendiente({ ruta: location.pathname, fecha, doctorId: matriculaNum, horario: slot, obraSocialId: '' });
    if (!estaAutenticado) {
      navigate("/registro", {
        state: { from: location.pathname + location.search, mensaje: "Creá una cuenta para reservar un turno." },
      });
      return;
    }
    setEspecialidadElegida(filtroEspecialidad);
    setPrimeraConsulta(null);
    setSlotElegido(slot);
    limpiarErrorReserva();
    setObraSocialId("");
  };

  async function actualizarDisponibilidadTrasError(horario: string) {
    const horariosDisponibles = await getDisponibilidadDoctor(matriculaNum, fecha).catch(() => null);
    if (!horariosDisponibles) {
      return;
    }

    setSlots(horariosDisponibles);
    if (!horariosDisponibles.includes(horario)) {
      setSlotElegido(null);
      borrarReservaPendiente();
      setErrorSlots("El horario que elegiste ya no está disponible. Elegí otro horario.");
    }
  }

  function confirmarTurnoSeleccionado() {
    if (!slotElegido || especialidadId === "" || obraSocialId === "" || primeraConsulta === null) {
      return;
    }

    const doctorId = matriculaNum;
    return confirmarReserva(
      {
        ruta: location.pathname,
        fecha,
        doctorId,
        horario: slotElegido,
        obraSocialId,
        especialidadId,
        primeraConsulta,
      },
      () => actualizarDisponibilidadTrasError(slotElegido),
    );
  }

  if (loadingDoctor) {
    return (
      <Container maxWidth="md" sx={estilos.estadoCargaDoctor}>
        <CircularProgress />
      </Container>
    );
  }

  if (errorDoctor || !doctor) {
    return (
      <Container maxWidth="md" sx={{ paddingY: 4 }}>
        <Alert severity="error">{errorDoctor ?? "Doctor no encontrado."}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: 2, sm: 3 } }}>
      <Box component="header" sx={estilos.encabezado}>
        <Link component={RouterLink} to="/doctores" variant="body2">Volver a Doctores</Link>
        <Typography variant="h4" component="h1">Reservá con tu médico</Typography>
        <Typography color="text.secondary">Elegí el día y el horario de la reserva simulada. Los turnos no brindan atención médica.</Typography>
      </Box>

      <Box sx={estilos.contenido}>
        <Paper component="aside" aria-label="Profesional" variant="outlined" sx={estilos.profesional}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Avatar src={doctor.foto ?? undefined} alt={`${doctor.nombre} ${doctor.apellido}`} sx={estilos.avatar}>
              <PersonIcon />
            </Avatar>
            <Box>
              <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                {nombreProfesional(doctor)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Matrícula {doctor.matricula}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ marginTop: 1, flexWrap: "wrap" }}>
                {doctor.especialidades?.map((esp) => (
                  <Chip
                    key={esp.idEspecialidad}
                    label={esp.descripcionEsp}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        </Paper>

        <Paper component="section" aria-label="Fecha y horario" variant="outlined" sx={estilos.reserva}>
          <Box sx={estilos.grillaReserva}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" component="h2" sx={estilos.tituloPaso}>1. Elegí una fecha</Typography>
              <CalendarioTurnos
                compacto
                fecha={fecha}
                onCambiarFecha={(nuevaFecha) => { if (nuevaFecha === fecha) return; borrarReservaPendiente(); setFecha(nuevaFecha); setSlotElegido(null); setLoadingSlots(true); }}
                fechasConTurnos={fechasConTurnos}
                onCambiarMes={cargarMesDisponible}
              />
            </Box>
            <Box sx={estilos.columnaHorarios}>
              <Typography variant="subtitle1" component="h2" sx={estilos.tituloPaso}>2. Elegí un horario</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 1 }}>
                {new Date(`${fecha}T00:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
              </Typography>

              {errorSlots && (
                <Alert severity="error" sx={{ marginBottom: 2 }}>
                  {errorSlots}
                </Alert>
              )}

              {loadingSlots ? (
                <Box sx={estilos.estadoCargaHorarios}>
                  <CircularProgress size={28} />
                </Box>
              ) : slots.length === 0 ? (
                <Alert severity="info" sx={{ backgroundColor: '#D7EBF7', border: '1px solid #94BED4' }}>
                  No hay horarios disponibles para esta fecha.
                </Alert>
              ) : (
                <HorariosPorFranja key={fecha} horarios={slots} onContinuar={elegirSlot} />
              )}
            </Box>
          </Box>
        </Paper>
      </Box>

      {doctor && slotElegido && <ConfirmacionTurno
        doctor={doctor}
        especialidadId={especialidadId}
        onEspecialidad={setEspecialidadElegida}
        horario={slotElegido}
        obrasSociales={obrasSociales}
        obraSocialId={obraSocialId}
        cargandoObrasSociales={cargandoObrasSociales}
        reservando={reservando}
        confirmado={confirmado}
        error={errorReserva}
        onObraSocial={(seleccion) => {
          setObraSocialId(seleccion);
          guardarReservaPendiente({ ruta: location.pathname, fecha, doctorId: doctor.matricula, horario: slotElegido, obraSocialId: seleccion });
        }}
        primeraConsulta={primeraConsulta}
        onPrimeraConsulta={setPrimeraConsulta}
        onConfirmar={confirmarTurnoSeleccionado}
        onCancelar={() => { borrarReservaPendiente(); setSlotElegido(null); }}
      />}
    </Container>
  );
}
