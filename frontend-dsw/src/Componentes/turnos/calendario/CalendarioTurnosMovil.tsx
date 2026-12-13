import { useEffect, useState } from 'react';
import { Alert, Box, Button, CardActionArea, Chip, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import CancelIcon from '@mui/icons-material/Cancel';
import { nombreProfesional, estadosTurno, type EstadoTurno, type Turno, type TurnoParaDoctor } from '../../../Tipos/dominio';
import { colores } from '../../../tema';
import { coloresEstadoTurno, estiloEtiquetaEstadoTurno } from './coloresEstadoTurno';

const estilos = {
  selectorVista: {
    marginBottom: 2,
    gap: 0.75,
    '& .MuiToggleButtonGroup-grouped': {
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1,
      margin: 0,
      '&.Mui-selected': {
        borderColor: 'primary.main',
        fontWeight: 700,
      },
    },
  },
  grillaMes: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    marginY: 2,
    borderTop: '1px solid var(--fc-border-color)',
    borderLeft: '1px solid var(--fc-border-color)',
    '& > *': {
      borderRight: '1px solid var(--fc-border-color)',
      borderBottom: '1px solid var(--fc-border-color)',
      borderRadius: 0,
    },
  },
  diaSemana: {
    textAlign: 'center',
    paddingY: 1,
    fontSize: 'clamp(0.56rem, 2.5vw, 0.75rem)',
    fontWeight: 700,
    overflowWrap: 'anywhere',
  },
  contadorTurnos: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    fontSize: '0.7rem',
    minHeight: 16,
    fontWeight: 700,
  },
  encabezadoFecha: {
    backgroundColor: 'action.hover',
    borderRadius: 1,
    padding: 1,
    marginBottom: 1,
    fontWeight: 700,
  },
  tarjetaTurno: {
    overflow: 'hidden',
    borderRadius: 2,
    borderColor: 'var(--fc-border-color)',
  },
  encabezadoTurno: {
    flexWrap: 'wrap',
    gap: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 1,
  },
  verDetalle: {
    marginTop: 1.5,
    border: 1,
    borderColor: 'primary.main',
    borderRadius: 1,
    textAlign: 'center',
    paddingY: 1,
    color: 'primary.main',
    fontWeight: 600,
  },
};

const zona = 'America/Argentina/Buenos_Aires';
const diaArgentina = (valor: Date) => new Date(+valor - 3 * 3600000).toISOString().slice(0, 10);
const fechaUTC = (dia: string) => new Date(`${dia}T12:00:00Z`);
const sumarDias = (dia: string, cantidad: number) => new Date(+fechaUTC(dia) + cantidad * 86400000).toISOString().slice(0, 10);
const lunes = (dia: string) => sumarDias(dia, -((fechaUTC(dia).getUTCDay() + 6) % 7));
const inicioDia = (dia: string) => `${dia}T00:00:00-03:00`;
const formatoDia = new Intl.DateTimeFormat('es-AR', { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long' });
const formatoDiaSemana = new Intl.DateTimeFormat('es-AR', { timeZone: zona, weekday: 'long' });
const formatoMes = new Intl.DateTimeFormat('es-AR', { timeZone: zona, month: 'long', year: 'numeric' });
const formatoHora = new Intl.DateTimeFormat('es-AR', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const bordeNavegacion = { border: '1px solid', borderColor: colores.acero, borderRadius: 1 };
const finTurno = (t: Turno) => new Date(+new Date(t.fechaHoraTurno) + (t.duracionTurnoMinutos ?? 1) * 60000);
const enDia = (t: Turno, dia: string) => +new Date(t.fechaHoraTurno) < +new Date(inicioDia(sumarDias(dia, 1))) && +finTurno(t) > +new Date(inicioDia(dia));

function PuntoEstado({ estado, size }: { estado: EstadoTurno; size: number }) {
  return <Box component="span" aria-hidden="true" sx={{
    display: 'inline-block',
    width: size,
    height: size,
    flexShrink: 0,
    borderRadius: '50%',
    backgroundColor: coloresEstadoTurno[estado],
  }} />;
}

export default function CalendarioTurnosMovil({ turnos, medico, onRango, onSeleccionar, cargando = false }: {
  turnos: Turno[]; medico: boolean; onRango: (rango: { desde: string; hasta: string }) => void;
  onSeleccionar: (turno: Turno) => void; cargando?: boolean;
}) {
  const [vista, setVista] = useState('semana');
  const [dia, setDia] = useState(() => diaArgentina(new Date()));
  const hoy = diaArgentina(new Date());
  const primerDiaMes = dia.slice(0, 8) + '01';
  const desdeDia = vista === 'mes' ? lunes(primerDiaMes) : vista === 'semana' ? lunes(dia) : dia;
  const hastaDia = sumarDias(desdeDia, vista === 'mes' ? 42 : vista === 'semana' ? 7 : 1);
  const desde = inicioDia(desdeDia);
  const hasta = inicioDia(hastaDia);
  useEffect(() => { onRango({ desde, hasta }); }, [desde, hasta, onRango]);

  const mover = (cantidad: number) => {
    if (vista !== 'mes') setDia(sumarDias(dia, cantidad * (vista === 'semana' ? 7 : 1)));
    else {
      const actual = fechaUTC(primerDiaMes);
      actual.setUTCMonth(actual.getUTCMonth() + cantidad);
      setDia(actual.toISOString().slice(0, 10));
    }
  };
  const ordenados = [...turnos].sort((a, b) => Date.parse(a.fechaHoraTurno) - Date.parse(b.fechaHoraTurno) || a.id - b.id);
  const dias = Array.from({ length: vista === 'semana' ? 7 : 1 }, (_, i) => vista === 'semana' ? sumarDias(desdeDia, i) : dia);
  const grupos = dias.map(fecha => ({ fecha, turnos: ordenados.filter(t => enDia(t, fecha)) }))
    .filter(g => vista !== 'semana' || g.fecha === hoy || g.turnos.length);
  const titulo = vista === 'mes' ? formatoMes.format(fechaUTC(dia)) : vista === 'dia' ? formatoDia.format(fechaUTC(dia))
    : `${formatoDia.format(fechaUTC(desdeDia))} – ${formatoDia.format(fechaUTC(sumarDias(hastaDia, -1)))}`;

  return <Box className="calendario" aria-label="Calendario móvil de turnos">
    <ToggleButtonGroup
      exclusive
      fullWidth
      color="primary"
      value={vista}
      onChange={(_, v) => { if (v) setVista(v); }}
      aria-label="Vista del calendario"
      sx={estilos.selectorVista}
    >
      <ToggleButton value="dia">Día</ToggleButton><ToggleButton value="semana">Semana</ToggleButton><ToggleButton value="mes">Mes</ToggleButton>
    </ToggleButtonGroup>
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton aria-label="Período anterior" onClick={() => mover(-1)} sx={bordeNavegacion}><ChevronLeft /></IconButton>
      <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 700, textAlign: 'center' }}>
        {titulo.charAt(0).toLocaleUpperCase('es-AR') + titulo.slice(1)}
      </Typography>
      <IconButton aria-label="Período siguiente" onClick={() => mover(1)} sx={bordeNavegacion}><ChevronRight /></IconButton>
    </Stack>
    <Box sx={{ textAlign: 'center', marginY: 1 }}><Button variant="outlined" onClick={() => setDia(diaArgentina(new Date()))}>{vista === 'semana' ? 'Esta semana' : vista === 'mes' ? 'Este mes' : 'Hoy'}</Button></Box>
    {vista === 'mes' && <>
      <Box role="group" aria-label="Elegir día del mes" sx={estilos.grillaMes}>
        {Array.from({ length: 7 }, (_, i) => formatoDiaSemana.format(fechaUTC(sumarDias(desdeDia, i)))).map(diaSemana => (
          <Typography key={diaSemana} aria-hidden="true" sx={estilos.diaSemana}>
            {diaSemana}
          </Typography>
        ))}
        {Array.from({ length: 42 }, (_, i) => {
          const fecha = sumarDias(desdeDia, i);
          const turnosDelDia = turnos.filter(t => enDia(t, fecha));
          const cantidad = turnosDelDia.length;
          const estadosDelDia = [...new Set(turnosDelDia.map(turno => turno.estado))];
          const actual = fecha.slice(0, 7) === dia.slice(0, 7);
          const esHoy = fecha === hoy;
          return <Button
            key={fecha}
            aria-pressed={fecha === dia}
            aria-label={[
              formatoDia.format(fechaUTC(fecha)),
              !cargando && `${cantidad} ${cantidad === 1 ? 'turno' : 'turnos'}`,
              !cargando && estadosDelDia.length > 0 && estadosDelDia.map(estado => estadosTurno[estado]).join(', '),
            ].filter(Boolean).join(', ')}
            onClick={() => setDia(fecha)}
            aria-current={esHoy ? 'date' : undefined}
            variant={fecha === dia ? 'contained' : 'text'}
            sx={{
              minWidth: 0,
              minHeight: 56,
              padding: 0.5,
              flexDirection: 'column',
              color: fecha === dia || esHoy ? 'primary.contrastText' : actual ? 'text.primary' : 'text.secondary',
              '&[aria-current="date"]': {
                backgroundColor: 'primary.main',
                fontWeight: 700,
                '&:hover': { backgroundColor: 'primary.dark' },
              },
            }}
          >
            <span>{Number(fecha.slice(-2))}</span>
            <Box component="span" sx={estilos.contadorTurnos}>
              {!cargando && cantidad > 0 && <>
                {estadosDelDia.map(estado => <PuntoEstado key={estado} estado={estado} size={5} />)}
                {cantidad}
              </>}
            </Box>
          </Button>;
        })}
      </Box>
    </>}
    {!cargando && <Stack spacing={2} sx={{ marginTop: 2 }}>
      {!grupos.length && <Alert severity="info">No hay turnos en esta semana con los filtros seleccionados.</Alert>}
      {grupos.map(grupo => <Box component="section" key={grupo.fecha} aria-label={formatoDia.format(fechaUTC(grupo.fecha))}>
        <Typography component="h4" variant="subtitle1" aria-current={grupo.fecha === hoy ? 'date' : undefined}
          aria-live={vista === 'mes' ? 'polite' : undefined}
          sx={grupo.fecha === hoy ? { ...estilos.encabezadoFecha, bgcolor: 'primary.main', color: 'primary.contrastText' } : estilos.encabezadoFecha}>
          {grupo.fecha === hoy && 'Hoy · '}{formatoDia.format(fechaUTC(grupo.fecha))} · {grupo.turnos.length} {grupo.turnos.length === 1 ? 'turno' : 'turnos'}
        </Typography>
        {!grupo.turnos.length && <Alert severity="info">No hay turnos para este día.</Alert>}
        <Stack spacing={1.5}>{grupo.turnos.map(t => {
          const inicio = new Date(t.fechaHoraTurno);
          const fin = finTurno(t);
          const paciente = (t as TurnoParaDoctor).paciente;
          const nombre = medico ? `${paciente?.nombre ?? ''} ${paciente?.apellido ?? ''}`.trim() || 'Paciente' : nombreProfesional(t.doctor);
          return <Paper variant="outlined" key={t.id} sx={estilos.tarjetaTurno}>
            <CardActionArea onClick={() => onSeleccionar(t)} sx={{ padding: 2, textAlign: 'left' }}>
              <Stack direction="row" sx={estilos.encabezadoTurno}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  {t.estado === 'cancelado'
                    ? <CancelIcon sx={{ color: 'error.main', fontSize: 18 }} />
                    : <PuntoEstado estado={t.estado} size={9} />}
                  <Typography sx={{ fontWeight: 700, fontSize: '1.1rem' }}>{formatoHora.format(inicio)}{t.duracionTurnoMinutos ? `–${formatoHora.format(fin)}` : ''}</Typography>
                </Stack>
                <Chip
                  size="small"
                  label={estadosTurno[t.estado]}
                  sx={estiloEtiquetaEstadoTurno(t.estado)}
                />
              </Stack>
              {diaArgentina(inicio) < grupo.fecha && <Typography variant="body2" color="text.secondary">Continúa desde el día anterior</Typography>}
              {diaArgentina(fin) > diaArgentina(inicio) && t.duracionTurnoMinutos && <Typography variant="body2" color="text.secondary">Finaliza el {formatoDia.format(fin)}</Typography>}
              {!t.duracionTurnoMinutos && <Typography variant="body2" color="text.secondary">Duración por verificar</Typography>}
              <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{nombre}</Typography>
              <Typography color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{t.especialidad ?? 'Especialidad sin registro'}</Typography>
              <Box sx={estilos.verDetalle}>Ver detalle</Box>
            </CardActionArea>
          </Paper>;
        })}</Stack>
      </Box>)}
    </Stack>}
  </Box>;
}
