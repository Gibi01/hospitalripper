import { useEffect, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import luxonPlugin from '@fullcalendar/luxon3';
import esLocale from '@fullcalendar/core/locales/es';
import type { EventApi } from '@fullcalendar/core';
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, LinearProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import { completarDuracion, guardarAgenda, obtenerAgenda, revisarAgenda, type BloqueAgenda, type ImpactoAgenda, type AgendaMensual } from '../../Servicios/doctores/agendaService';
import '../turnos/calendario/calendario.css';
import { colores } from '../../tema';
import VistaPreviaBloque from './VistaPreviaBloque';

const hoy = () => fechaLocal(new Date());
const minutosPorDia = 1440;
type HorarioEnEdicion = Omit<BloqueAgenda, 'terminaDiaSiguiente'>;
const nuevo: Omit<HorarioEnEdicion, 'fecha'> = { horaInicio: '08:00', horaFin: '12:00', duracionTurnoMinutos: 30 };
type BloqueEnEdicion = Omit<HorarioEnEdicion, 'duracionTurnoMinutos'> & { duracionTurnoMinutos: string };
const minutos = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const local = (d: Date) => new Date(+d - 3 * 3600000);
const fechaLocal = (d: Date) => local(d).toISOString().slice(0, 10);
const hora = (d: Date) => local(d).toISOString().slice(11, 16);
const fecha = (s: string) => new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(s));

const mostrarDia = (dia: string) => new Intl.DateTimeFormat('es-AR', {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long',
}).format(new Date(`${dia}T00:00:00Z`));
const diaSiguiente = (dia: string) => dia
  ? mostrarDia(new Date(Date.parse(`${dia}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10))
  : 'día siguiente';

export default function EditorAgenda({ doctorId, onDirty }: { doctorId: number; onDirty?: (dirty: boolean) => void }) {
  const [agenda, setAgenda] = useState<AgendaMensual | null>(null);
  const [bloques, setBloques] = useState<BloqueAgenda[]>([]);
  const [dirty, setDirty] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [edicion, setEdicion] = useState<{ indice: number; bloque: BloqueEnEdicion } | null>(null);
  const [errorBloque, setErrorBloque] = useState('');
  const [impacto, setImpacto] = useState<ImpactoAgenda | null>(null);
  const [acepta, setAcepta] = useState(false);
  const [historicas, setHistoricas] = useState<Record<number, string>>({});
  const [mesVisible, setMesVisible] = useState(() => hoy().slice(0, 7));
  const calendario = useRef<FullCalendar>(null);
  const cargar = async () => {
    setCargando(true); setError('');
    try { const data = await obtenerAgenda(doctorId); setAgenda(data); setBloques(data.bloques); setDirty(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cargar la agenda'); }
    finally { setCargando(false); }
  };
  useEffect(() => {
    let vigente = true;
    obtenerAgenda(doctorId).then(data => { if (vigente) { setAgenda(data); setBloques(data.bloques); } })
      .catch(e => { if (vigente) setError(e.message); }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [doctorId]);
  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
  useEffect(() => {
    if (!dirty) return;
    const avisar = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', avisar);
    // BrowserRouter no dispone del bloqueador de navegación de los data routers.
    const navegar = (e: MouseEvent) => {
      const enlace = (e.target as HTMLElement).closest('a[href]');
      if (enlace && !window.confirm('Hay cambios de agenda sin guardar. ¿Querés descartarlos y salir?')) { e.preventDefault(); e.stopPropagation(); }
    };
    document.addEventListener('click', navegar, true);
    return () => { window.removeEventListener('beforeunload', avisar); document.removeEventListener('click', navegar, true); };
  }, [dirty]);
  const cambiar = (lista: BloqueAgenda[]) => { setBloques(lista); setDirty(true); setImpacto(null); setAviso(''); };
  const abrirEdicion = (indice: number, { fecha, horaInicio, horaFin, duracionTurnoMinutos }: HorarioEnEdicion) => {
    setError('');
    setErrorBloque('');
    setEdicion({ indice, bloque: { fecha, horaInicio, horaFin, duracionTurnoMinutos: String(duracionTurnoMinutos) } });
  };
  const modificarBloque = (cambios: Partial<BloqueEnEdicion>) => {
    setErrorBloque('');
    setEdicion(actual => actual && { ...actual, bloque: { ...actual.bloque, ...cambios } });
  };
  const bloque = edicion?.bloque;
  const inicioBloque = bloque?.horaInicio ? minutos(bloque.horaInicio) : NaN;
  const finBloque = bloque?.horaFin ? minutos(bloque.horaFin) : NaN;
  const terminaDiaSiguiente = finBloque <= inicioBloque;
  const totalBloque = finBloque - inicioBloque + (terminaDiaSiguiente ? minutosPorDia : 0);
  const horarioValido = totalBloque > 0 && totalBloque <= minutosPorDia;
  const duracion = Number(bloque?.duracionTurnoMinutos);
  const duracionValida = Number.isSafeInteger(duracion) && duracion > 0;

  const aplicarBloque = () => {
    if (!edicion) return;
    if (!duracionValida) {
      setErrorBloque('Ingresá una duración de al menos 1 minuto, en números enteros.');
      return;
    }
    if (!edicion.bloque.fecha || !horarioValido) {
      setErrorBloque('Ingresá una fecha y horarios de inicio y fin válidos.');
      return;
    }
    if (totalBloque % duracion !== 0) {
      setErrorBloque(`La duración de ${duracion} min no encaja en un bloque de ${totalBloque} min. Ajustá la duración o el horario para que entren turnos completos.`);
      return;
    }
    const b: BloqueAgenda = { ...edicion.bloque, duracionTurnoMinutos: duracion, terminaDiaSiguiente };
    cambiar(edicion.indice < 0 ? [...bloques, b] : bloques.map((v, i) => i === edicion.indice ? b : v)); setEdicion(null);
  };
  const abrirDesdeFechas = (indice: number, inicio: Date, fin: Date, duracionTurnoMinutos = 30) => {
    if (+fin - +inicio > minutosPorDia * 60_000) {
      setError('El bloque debe durar hasta 24 horas.');
      return;
    }
    abrirEdicion(indice, { fecha: fechaLocal(inicio), horaInicio: hora(inicio), horaFin: hora(fin), duracionTurnoMinutos });
  };
  const mover = (event: EventApi, revert: () => void) => {
    const indice = Number(event.extendedProps.indice);
    if (event.start && event.end) abrirDesdeFechas(indice, event.start, event.end, bloques[indice].duracionTurnoMinutos);
    revert();
  };
  const eventos = bloques.map((b, indice) => {
    const medianoche = Date.parse(`${b.fecha}T00:00:00-03:00`);
    const inicio = new Date(medianoche + minutos(b.horaInicio) * 60_000);
    const fin = new Date(medianoche + (minutos(b.horaFin) + (b.terminaDiaSiguiente ? minutosPorDia : 0)) * 60_000);
    return { id: String(indice), start: inicio.toISOString(), end: fin.toISOString(), title: `Turnos de ${b.duracionTurnoMinutos} min`, extendedProps: { indice }, backgroundColor: colores.superficieSuave, textColor: colores.grafito, borderColor: colores.acero };
  });
  const bloquesDelMes = bloques.map((bloque, indice) => ({ bloque, indice }))
    .filter(({ bloque }) => bloque.fecha.startsWith(mesVisible))
    .sort((a, b) => a.bloque.fecha.localeCompare(b.bloque.fecha) || a.bloque.horaInicio.localeCompare(b.bloque.horaInicio));
  const revisar = async () => {
    if (!agenda) return;
    setCargando(true); setError('');
    try { setImpacto(await revisarAgenda(doctorId, agenda.version, bloques)); setAcepta(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo revisar la agenda'); }
    finally { setCargando(false); }
  };
  const guardar = async () => {
    if (!agenda || !impacto) return;
    setCargando(true); setError('');
    try {
      await guardarAgenda(doctorId, agenda.version, bloques, impacto.token, acepta);
      setImpacto(null); await cargar(); setAviso('Agenda guardada. Los turnos anteriores conservan su horario y duración.');
    } catch (e) { setImpacto(null); setError(`${e instanceof Error ? e.message : 'No se pudo guardar'}. Si hubo un error de conexión, recargá para verificar el estado antes de reintentar.`); }
    finally { setCargando(false); }
  };
  return <Stack spacing={2}>
    <Alert severity="info">Cargá bloques para fechas concretas. Los turnos ya reservados conservan su horario y duración. Horarios de Argentina.</Alert>
    {error && <Alert severity="error">{error}</Alert>}{aviso && <Alert severity="success">{aviso}</Alert>}
    {agenda && !agenda.activo && <Alert severity="warning">El profesional está dado de baja. Su agenda no admite nuevas reservas ni cambios.</Alert>}
    {agenda?.sinDuracion.map(t => <Paper variant="outlined" key={t.id} sx={{ padding: 2 }}><Stack spacing={1}>
      <Typography>Verificá la duración pactada del turno #{t.id}: {fecha(t.fechaHoraTurno)}.</Typography>
      <TextField
        type="number"
        label={`Duración del turno ${t.id} (min)`}
        value={historicas[t.id] ?? ''}
        onChange={e => setHistoricas(v => ({ ...v, [t.id]: e.target.value }))}
      />
      <Button disabled={cargando || !historicas[t.id]} onClick={async () => { setCargando(true); try { await completarDuracion(doctorId, t.id, Number(historicas[t.id])); await cargar(); } catch (e) { setError(String(e)); } finally { setCargando(false); } }}>Registrar duración verificada</Button>
    </Stack></Paper>)}
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
      <Button
        variant="contained"
        disabled={cargando || !agenda?.activo || !!agenda.sinDuracion.length}
        onClick={() => abrirEdicion(-1, { ...nuevo, fecha: hoy().startsWith(mesVisible) ? hoy() : `${mesVisible}-01` })}
      >Agregar bloque</Button>
      <Button disabled={cargando || !agenda?.activo || !bloquesDelMes.length} onClick={() => { if (window.confirm('¿Quitar los bloques de este mes del borrador? Los turnos reservados se conservarán.')) cambiar(bloques.filter(b => !b.fecha.startsWith(mesVisible))); }}>Vaciar mes</Button>
      <Button disabled={cargando} onClick={() => { if (!dirty || window.confirm('¿Descartar los cambios sin guardar y recargar?')) void cargar(); }}>Recargar / descartar</Button>
      <Button variant="contained" disabled={!dirty || cargando || !agenda?.activo} onClick={revisar}>Revisar y guardar agenda</Button>
    </Stack>
    {dirty && <Alert severity="warning">Cambios sin guardar. Aplicá los bloques al borrador y luego revisá la agenda para confirmarla.</Alert>}
    {cargando && <LinearProgress />}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 240px' }, gap: 2, alignItems: 'start' }}>
    <Paper variant="outlined" sx={{ padding: { xs: 1, md: 2 } }} className="calendario">
      <Typography variant="h6" sx={{ marginBottom: 2 }}>Calendario de disponibilidad</Typography>
      <FullCalendar
        ref={calendario}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, luxonPlugin]}
        locale={esLocale}
        timeZone="America/Argentina/Buenos_Aires"
        initialDate={hoy()}
        initialView="dayGridMonth"
        firstDay={1}
        headerToolbar={{ left: 'prev,next', center: 'title', right: 'dayGridMonth,timeGridDay' }}
        dayMaxEvents={3}
        datesSet={({ view }) => setMesVisible(fechaLocal(view.currentStart).slice(0, 7))}
        dateClick={({ date, allDay }) => {
          if (allDay && !cargando && agenda?.activo && !agenda.sinDuracion.length) abrirEdicion(-1, { ...nuevo, fecha: fechaLocal(date) });
        }}
        allDaySlot={false}
        slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        height={620}
        scrollTime="08:00:00"
        slotMinTime="00:00:00"
        slotMaxTime="24:00:00"
        slotDuration="00:30:00"
        snapDuration="00:15:00"
        editable={!cargando && !!agenda?.activo && !agenda.sinDuracion.length}
        selectable={!cargando && !!agenda?.activo && !agenda.sinDuracion.length}
        eventResizableFromStart
        eventInteractive
        events={eventos}
        select={info => { if (!info.allDay) abrirDesdeFechas(-1, info.start, info.end); calendario.current?.getApi().unselect(); }}
        eventClick={({ event }) => { if (!cargando && agenda?.activo) { const indice = Number(event.extendedProps.indice); abrirEdicion(indice, bloques[indice]); } }}
        eventDrop={info => mover(info.event, info.revert)}
        eventResize={info => mover(info.event, info.revert)}
      />
      <Typography variant="body2" color="text.secondary" sx={{ marginTop: 2 }}>
        Elegí una fecha para agregar un bloque o seleccioná uno para editarlo.
      </Typography>
    </Paper>
    <Paper component="aside" variant="outlined" sx={{ padding: 2 }}>
      <Typography variant="h6" component="h2">Bloques de atención</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ marginBottom: 1 }}>
        {bloquesDelMes.length === 0 ? 'Este mes no tiene bloques cargados.' : `${bloquesDelMes.length} ${bloquesDelMes.length === 1 ? 'bloque' : 'bloques'} este mes`}
      </Typography>
      <Stack spacing={1}>
        {bloquesDelMes.map(({ bloque: b, indice: i }) => (
          <Box key={i} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, padding: 1 }}>
            <Typography variant="subtitle2">{mostrarDia(b.fecha)}</Typography>
            <Typography variant="body2" color="text.secondary">
              {b.horaInicio}–{b.horaFin}{b.terminaDiaSiguiente ? ' (+1 día)' : ''} · {b.duracionTurnoMinutos} min
            </Typography>
            <Button
              size="small"
              disabled={cargando || !agenda?.activo}
              onClick={() => abrirEdicion(i, b)}
              aria-label={`Editar bloque del ${mostrarDia(b.fecha)} de ${b.horaInicio} a ${b.horaFin}`}
            >
              Editar
            </Button>
          </Box>
        ))}
      </Stack>
    </Paper>
    </Box>
    <Dialog open={!!edicion} onClose={() => setEdicion(null)} fullWidth maxWidth="sm"><DialogTitle>{edicion?.indice === -1 ? 'Agregar bloque' : 'Editar bloque'}</DialogTitle>
      <DialogContent>{edicion && <Stack spacing={2} sx={{ paddingTop: 1 }}>
        <TextField
          type="date"
          label="Fecha"
          slotProps={{ inputLabel: { shrink: true } }}
          value={edicion.bloque.fecha}
          onChange={e => modificarBloque({ fecha: e.target.value })}
        />
        <TextField
          type="time"
          label="Inicio"
          slotProps={{ inputLabel: { shrink: true } }}
          value={edicion.bloque.horaInicio}
          onChange={e => modificarBloque({ horaInicio: e.target.value })}
        />
        <TextField
          type="time"
          label="Fin"
          slotProps={{ inputLabel: { shrink: true } }}
          value={edicion.bloque.horaFin}
          onChange={e => modificarBloque({ horaFin: e.target.value })}
          helperText={terminaDiaSiguiente && `Finaliza el ${diaSiguiente(edicion.bloque.fecha)}${totalBloque === minutosPorDia ? ' · Bloque de 24 horas' : ''}`}
        />
        <TextField
          type="number"
          label="Duración del turno (minutos)"
          slotProps={{ htmlInput: { min: 1, step: 1 } }}
          value={edicion.bloque.duracionTurnoMinutos}
          onChange={e => modificarBloque({ duracionTurnoMinutos: e.target.value })}
        />
        {errorBloque && <Alert severity="error">{errorBloque}</Alert>}
        {horarioValido && duracionValida && <VistaPreviaBloque inicio={inicioBloque} total={totalBloque} duracion={duracion} />}
      </Stack>}</DialogContent><DialogActions sx={{ flexWrap: 'wrap' }}>
        {edicion && edicion.indice >= 0 && <Button color="error" onClick={() => { cambiar(bloques.filter((_, i) => i !== edicion.indice)); setEdicion(null); }}>Eliminar del borrador</Button>}
        <Button onClick={() => setEdicion(null)}>Cancelar</Button><Button variant="contained" onClick={aplicarBloque}>Aplicar al borrador</Button>
      </DialogActions></Dialog>
    <Dialog open={!!impacto} onClose={() => { if (!cargando) setImpacto(null); }} fullWidth maxWidth="sm"><DialogTitle>Confirmar nueva agenda</DialogTitle><DialogContent>
      <Typography sx={{ marginBottom: 2 }}>{bloques.length} bloques en la agenda. Se aplicarán a nuevas reservas; las anteriores no cambian.</Typography>
      {!bloques.length && <Alert severity="warning">No se ofrecerán nuevos horarios.</Alert>}
      {impacto?.excepciones.length ? <><Alert severity="warning">{impacto.excepciones.length} reservas quedan fuera de la nueva disponibilidad y deben atenderse como se acordó.</Alert><Box component="ul">{impacto.excepciones.map(t => <li key={t.id}>{fecha(t.fechaHoraTurno)} · {t.duracionTurnoMinutos} min</li>)}</Box><FormControlLabel label="Confirmo que se atenderán estas reservas en sus horarios originales" control={<Checkbox checked={acepta} onChange={(_, v) => setAcepta(v)} />} /></> : <Alert severity="success">No hay reservas fuera de la disponibilidad propuesta.</Alert>}
    </DialogContent><DialogActions><Button disabled={cargando} onClick={() => setImpacto(null)}>Volver</Button><Button
      variant="contained"
      disabled={cargando || (!!impacto?.excepciones.length && !acepta)}
      onClick={guardar}
    >Confirmar agenda</Button></DialogActions></Dialog>
  </Stack>;
}
