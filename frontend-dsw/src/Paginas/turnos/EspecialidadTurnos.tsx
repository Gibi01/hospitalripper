import HorariosPorFranja from '../../Componentes/turnos/reserva/HorariosPorFranja';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import TituloSeccion from '../../Componentes/comunes/TituloSeccion';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import AccessTimeOutlined from '@mui/icons-material/AccessTimeOutlined';
import PersonOutline from '@mui/icons-material/PersonOutlineRounded';
// aca se elige primero el horario disponible (de cualquier doctor de la especialidad) y
// despues se muestra que doctor/es atienden en ese horario para terminar de elegir
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Container,
  Typography,
  Box,
  Paper,
  Stack,
  CircularProgress,
  Alert,
  Button,
  Chip,
  List,
  ListItemButton,
  ListItemText,
  Avatar,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import { nombreProfesional, type ObraSocial, type SlotEspecialidad } from '../../Tipos/dominio';
import {
  getDisponibilidadEspecialidad,
  getDisponibilidadMesEspecialidad,
} from "../../Servicios/turnos/turnosService";
import { getObrasSociales } from "../../Servicios/catalogos/obraSocialService";
import { useAuth } from "../../Contextos/AuthContext";
import { formatearFechaHora } from "../../Utilidades/formatoFechaHora";
import ConfirmacionTurno from "../../Componentes/turnos/reserva/ConfirmacionTurno";
import { useConfirmarReserva } from "../../Componentes/turnos/reserva/useConfirmarReserva";
import CalendarioTurnos from "../../Componentes/turnos/calendario/CalendarioTurnos";
import { guardarReservaPendiente, leerReservaPendiente, borrarReservaPendiente } from '../../Servicios/turnos/reservaPendiente';

const estilos = {
  grillaReserva: {
    display: "grid",
    gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(220px, 316px) minmax(0, 1fr)" },
    gap: 2,
  },
  columnaHorarios: {
    minWidth: 0,
    borderStyle: 'solid',
    borderWidth: { xs: '1px 0 0', sm: '0 0 0 1px' },
    borderColor: 'divider',
    paddingTop: { xs: 1.5, sm: 0 },
    paddingLeft: { sm: 2 },
  },
  estadoCarga: {
    display: "flex",
    justifyContent: "center",
    paddingY: 6,
  },
  seccionDoctores: {
    marginTop: 3,
    borderTop: 1,
    borderColor: "divider",
    paddingTop: 3,
  },
  opcionDoctor: {
    width: "100%",
    textAlign: "left",
    border: 1,
    borderColor: "primary.main",
    borderRadius: 1,
    marginBottom: 1,
  },
};

function hoyISO(): string {
  const hoy = new Date();
  const offsetMs = hoy.getTimezoneOffset() * 60000;
  return new Date(hoy.getTime() - offsetMs).toISOString().slice(0, 10);
}

export default function EspecialidadTurnos() {
  const { id } = useParams<{ id: string }>();
  const idEspecialidad = Number(id);
  const navigate = useNavigate();
  const location = useLocation();
  const { estaAutenticado } = useAuth();

  const [fecha, setFecha] = useState(() => leerReservaPendiente(location.pathname)?.fecha ?? hoyISO());
  const [fechasConTurnos, setFechasConTurnos] = useState<Set<string>>(new Set());
  const [slots, setSlots] = useState<SlotEspecialidad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [obrasSociales, setObrasSociales] = useState<ObraSocial[]>([]);
  const [obraSocialId, setObraSocialId] = useState<number | "sin-obra-social" | "">("");
  const [cargandoObrasSociales, setCargandoObrasSociales] = useState(false);

  const [horarioElegido, setHorarioElegido] = useState<string | null>(null);
  const [doctorElegido, setDoctorElegido] = useState<SlotEspecialidad["doctor"] | null>(null);
  const {
    confirmarReserva,
    confirmado,
    errorReserva,
    limpiarErrorReserva,
    reservando,
  } = useConfirmarReserva();

  useEffect(() => {
    if (!idEspecialidad) return;
    let cancelado = false;
    setHorarioElegido(null);
    setDoctorElegido(null);
    setLoading(true);
    setError(null);
    getDisponibilidadEspecialidad(idEspecialidad, fecha)
      .then((disponibles) => {
        if (cancelado) return;
        setSlots(disponibles);
        const pendiente = leerReservaPendiente(location.pathname);
        if (!estaAutenticado || !pendiente || pendiente.fecha !== fecha) return;
        const elegido = disponibles.find(slot => slot.fechaHoraTurno === pendiente.horario && slot.doctor.matricula === pendiente.doctorId);
        if (elegido && Date.parse(pendiente.horario) > Date.now()) {
          setHorarioElegido(pendiente.horario);
          setDoctorElegido(elegido.doctor);
          setObraSocialId(pendiente.obraSocialId);
        } else {
          borrarReservaPendiente();
          setError('El horario que elegiste ya no está disponible. Elegí otro horario.');
        }
      })
      .catch((err) => {
        if (!cancelado) setError(err instanceof Error ? err.message : "No se pudo obtener la disponibilidad.");
      })
      .finally(() => { if (!cancelado) setLoading(false); });
    return () => { cancelado = true; };
  }, [idEspecialidad, fecha, estaAutenticado, location.pathname]);

  useEffect(() => {
    setCargandoObrasSociales(true);
    getObrasSociales()
      .then(setObrasSociales)
      .catch(() => setObrasSociales([]))
      .finally(() => setCargandoObrasSociales(false));
  }, []);

  const cargarMesDisponible = (anio: number, mes: number) => {
    if (!idEspecialidad) return;
    getDisponibilidadMesEspecialidad(idEspecialidad, anio, mes)
      .then((fechas) => setFechasConTurnos(new Set(fechas)))
      .catch(() => {});
  };

  // agrupo por horario porque puede haber mas de un doctor en el mismo momento
  const horarios = useMemo(() => {
    const mapa = new Map<string, SlotEspecialidad["doctor"][]>();
    for (const slot of slots) {
      const lista = mapa.get(slot.fechaHoraTurno) ?? [];
      lista.push(slot.doctor);
      mapa.set(slot.fechaHoraTurno, lista);
    }
    return Array.from(mapa.entries()).sort(
      (a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime()
    );
  }, [slots]);

  const elegirHorario = (horario: string) => {
    borrarReservaPendiente();
    setHorarioElegido(horario);
    setDoctorElegido(null);
    limpiarErrorReserva();
  };

  const elegirDoctor = (doctor: SlotEspecialidad["doctor"]) => {
    if (!horarioElegido) return;
    guardarReservaPendiente({ ruta: location.pathname, fecha, doctorId: doctor.matricula, horario: horarioElegido, obraSocialId: '' });
    if (!estaAutenticado) {
      navigate("/registro", {
        state: { from: location.pathname, mensaje: "Creá una cuenta para reservar un turno." },
      });
      return;
    }
    setDoctorElegido(doctor);
    limpiarErrorReserva();
    setObraSocialId("");
  };

  async function actualizarDisponibilidadTrasError(horario: string, doctorId: number) {
    const horariosDisponibles = await getDisponibilidadEspecialidad(idEspecialidad, fecha).catch(() => null);
    if (!horariosDisponibles) {
      return;
    }

    setSlots(horariosDisponibles);
    if (!horariosDisponibles.some(
      (slot) => slot.fechaHoraTurno === horario && slot.doctor.matricula === doctorId,
    )) {
      setDoctorElegido(null);
      setHorarioElegido(null);
      borrarReservaPendiente();
      setError("El horario que elegiste ya no está disponible. Elegí otro horario.");
    }
  }

  function confirmarTurnoSeleccionado() {
    if (!horarioElegido || !doctorElegido || obraSocialId === "") {
      return;
    }

    const doctorId = doctorElegido.matricula;
    return confirmarReserva(
      {
        ruta: location.pathname,
        fecha,
        doctorId,
        horario: horarioElegido,
        obraSocialId,
        especialidadId: idEspecialidad,
      },
      () => actualizarDisponibilidadTrasError(horarioElegido, doctorId),
    );
  }

  const siguienteFecha = [...fechasConTurnos].filter(dia => dia > fecha && dia >= hoyISO()).sort()[0];

  function cambiarFecha(nuevaFecha: string) {
    if (nuevaFecha === fecha) return;
    borrarReservaPendiente();
    setFecha(nuevaFecha);
    setHorarioElegido(null);
    setDoctorElegido(null);
    setLoading(true);
  }

  return (
    <Container maxWidth="lg" sx={{ paddingY: 4 }}>
      <EncabezadoPagina>
        <Typography variant="h4" component="h1" gutterBottom>
          Turnos disponibles
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 3 }}>
          Elegí un día, un horario y después con qué doctor querés atenderte.
        </Typography>
      </EncabezadoPagina>
      <Paper variant="outlined" sx={{ padding: { xs: 1.5, sm: 2.5 } }}>
        <Box sx={estilos.grillaReserva}>
          <Box sx={{ minWidth: 0 }}>
            <TituloSeccion icono={<CalendarMonthOutlined />}>1. Elegí una fecha</TituloSeccion>
            <CalendarioTurnos
              compacto
              fecha={fecha}
              onCambiarFecha={cambiarFecha}
              fechasConTurnos={fechasConTurnos}
              onCambiarMes={cargarMesDisponible}
            />
          </Box>
          <Box sx={estilos.columnaHorarios}>
            <TituloSeccion icono={<AccessTimeOutlined />}>2. Elegí un horario</TituloSeccion>
            <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 2 }}>
              {new Date(`${fecha}T00:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
            </Typography>

            {error && (
              <Alert severity="error" sx={{ marginBottom: 2 }}>
                {error}
              </Alert>
            )}

            {loading ? (
              <Box sx={estilos.estadoCarga}>
                <CircularProgress />
              </Box>
            ) : horarios.length === 0 ? (
              <Alert severity="info" sx={{ backgroundColor: '#D7EBF7', border: '1px solid #94BED4' }}>
                No hay turnos disponibles para esta fecha.
                {siguienteFecha && !error && (
                  <Box sx={{ marginTop: 1 }}>
                    <Button variant="contained" onClick={() => cambiarFecha(siguienteFecha)}>
                      Ver horarios del {new Date(`${siguienteFecha}T00:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}
                    </Button>
                  </Box>
                )}
              </Alert>
            ) : (
              <Box>
                <HorariosPorFranja
                  key={fecha}
                  horarios={horarios.map(([horario]) => horario)}
                  onContinuar={elegirHorario}
                  onSeleccionar={() => { setHorarioElegido(null); setDoctorElegido(null); }}
                />
                {horarioElegido ? (
                  <Box component="section" aria-labelledby="doctores-disponibles" sx={estilos.seccionDoctores}>
                    <TituloSeccion id="doctores-disponibles" icono={<PersonOutline />}>
                      Elegí el doctor
                    </TituloSeccion>
                    <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 2 }}>
                      Horario: {formatearFechaHora(horarioElegido)}
                    </Typography>
                    <List component="div" disablePadding>
                      {(horarios.find(([h]) => h === horarioElegido)?.[1] ?? []).map((doctor) => (
                        <ListItemButton
                          component="button"
                          key={doctor.matricula}
                          onClick={() => elegirDoctor(doctor)}
                          sx={estilos.opcionDoctor}
                        >
                          <Avatar
                            src={doctor.foto ?? undefined}
                            alt={`${doctor.nombre} ${doctor.apellido}`}
                            sx={{ backgroundColor: "primary.main", marginRight: 2 }}
                          >
                            <PersonIcon />
                          </Avatar>
                          <ListItemText
                            primary={nombreProfesional(doctor)}
                            slotProps={{ secondary: { component: "div" } }}
                            secondary={
                              <Stack direction="row" spacing={1} sx={{ marginTop: 0.5, flexWrap: "wrap" }}>
                                {doctor.especialidades?.map((esp) => (
                                  <Chip key={esp.idEspecialidad} label={esp.descripcionEsp} size="small" />
                                ))}
                              </Stack>
                            }
                          />
                        </ListItemButton>
                      ))}
                    </List>
                  </Box>
                ) : (
                  <Alert severity="info" sx={{ marginTop: 3 }}>Seleccioná un horario para ver los doctores disponibles.</Alert>
                )}
              </Box>
            )}
          </Box>
        </Box>
      </Paper>

      {doctorElegido && horarioElegido && <ConfirmacionTurno
        doctor={doctorElegido}
        especialidadId={idEspecialidad}
        horario={horarioElegido}
        obrasSociales={obrasSociales}
        obraSocialId={obraSocialId}
        cargandoObrasSociales={cargandoObrasSociales}
        reservando={reservando}
        confirmado={confirmado}
        error={errorReserva}
        onObraSocial={(seleccion) => {
          setObraSocialId(seleccion);
          guardarReservaPendiente({ ruta: location.pathname, fecha, doctorId: doctorElegido.matricula, horario: horarioElegido, obraSocialId: seleccion });
        }}
        onConfirmar={confirmarTurnoSeleccionado}
        onCancelar={() => { borrarReservaPendiente(); setDoctorElegido(null); }}
      />}
    </Container>
  );
}
