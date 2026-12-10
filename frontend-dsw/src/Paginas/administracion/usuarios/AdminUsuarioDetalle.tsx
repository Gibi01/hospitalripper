import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, MenuItem, Paper, Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import EncabezadoPagina from '../../../Componentes/comunes/EncabezadoPagina';
import CalendarioTurnosReservados from '../../../Componentes/turnos/calendario/CalendarioTurnosReservados';
import { estiloEtiquetaEstadoTurno } from '../../../Componentes/turnos/calendario/coloresEstadoTurno';
import { colores } from '../../../tema';
import { useAuth } from '../../../Contextos/AuthContext';
import { darDeBajaUsuario, getPerfilAdmin, getHistorialAdmin, type UsuarioDetalleAdmin } from '../../../Servicios/usuarios/usuariosService';
import { nombreProfesional, estadosTurno, type TurnoParaDoctor } from '../../../Tipos/dominio';

const estilos = {
  grillaPerfil: {
    margin: 0,
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
    gap: 2,
  },
  campoPerfil: {
    borderBottom: 1,
    borderColor: colores.acero,
    paddingBottom: 2,
  },
  grillaFiltros: {
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
    gap: 2,
  },
};

const roles: Record<string, string> = { doctor: 'Médico', paciente: 'Paciente', admin: 'Administrador' };
const fecha = (s: string) => new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(s));

export default function AdminUsuarioDetalle() {
  const { id = '' } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'turnos' ? 'turnos' : 'perfil';
  const { usuario: administrador } = useAuth();
  const [confirmarBaja, setConfirmarBaja] = useState(false);
  const [procesandoBaja, setProcesandoBaja] = useState(false);
  const [errorBaja, setErrorBaja] = useState('');
  const [usuario, setUsuario] = useState<UsuarioDetalleAdmin | null>(null);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const retorno = typeof location.state?.busquedaUsuarios === 'string' ? location.state.busquedaUsuarios : '';
  useEffect(() => {
    let vigente = true;
    getPerfilAdmin(id).then(u => { if (vigente) setUsuario(u); }).catch(e => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [id, intento]);
  const cambiarTab = (valor: string) => setParams({ tab: valor }, { replace: true, state: location.state });
  const darDeBaja = async () => {
    if (!usuario || procesandoBaja) return;
    setProcesandoBaja(true);
    setErrorBaja('');
    try {
      await darDeBajaUsuario(usuario.id);
      setConfirmarBaja(false);
      setIntento(i => i + 1);
    } catch (e) {
      setErrorBaja(e instanceof Error ? e.message : 'No se pudo dar de baja al usuario');
    } finally {
      setProcesandoBaja(false);
    }
  };
  return <Container maxWidth="lg" sx={{ paddingY: 3 }}>
    <Button component={RouterLink} to={`/admin/usuarios${retorno}`} sx={{ marginBottom: 2 }}>← Volver a usuarios</Button>
    {error ? <Alert severity="error" action={<Button onClick={() => { setError(''); setIntento(i => i + 1); }}>Reintentar</Button>}>{error}</Alert>
      : !usuario ? <LinearProgress aria-label="Cargando perfil" /> : <>
        <EncabezadoPagina><Typography component="h1" variant="h4">{usuario.nombre} {usuario.apellido}</Typography>
          <Stack direction="row" spacing={1} sx={{ marginTop: 2 }}><Chip label={roles[usuario.rol] ?? usuario.rol} /></Stack>
        </EncabezadoPagina>
        <Tabs value={tab} onChange={(_, valor) => cambiarTab(valor)} sx={{ marginBottom: 3 }}><Tab value="perfil" label="Perfil" /><Tab value="turnos" label="Turnos" /></Tabs>
        {tab === 'perfil' ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(220px, 1fr)' }, gap: 2, alignItems: 'start' }}>
          <Paper variant="outlined" sx={{ padding: { xs: 2, sm: 3 } }}>
          <Typography component="h2" variant="h6" sx={{ marginBottom: 2 }}>Datos del usuario</Typography>
          <Box component="dl" sx={estilos.grillaPerfil}>
            {Object.entries({ DNI: usuario.dni, Email: usuario.email, Teléfono: usuario.telefonoCelular, Dirección: usuario.direccion, 'Fecha de alta': usuario.fechaAlta ? fecha(usuario.fechaAlta) : null,
              ...(usuario.doctor ? { Matrícula: String(usuario.doctor.matricula), Especialidades: usuario.doctor.especialidades.map(e => e.descripcionEsp).join(', ') } : {}) }).map(([label, valor]) => <Box key={label} sx={estilos.campoPerfil}><Typography component="dt" color="text.secondary">{label}</Typography><Typography component="dd" sx={{ margin: 0, overflowWrap: 'anywhere' }}>{valor || 'Sin registro'}</Typography></Box>)}
          </Box>
          </Paper>
          <Paper component="aside" variant="outlined" sx={{ padding: 2 }}>
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>Estado de la cuenta</Typography>
          <Chip label={usuario.activo ? 'Activo' : 'Dado de baja'} color={usuario.activo ? 'success' : 'default'} size="small" sx={{ marginY: 1 }} />
          <Stack spacing={1}>
            <Button variant="outlined" onClick={() => cambiarTab('turnos')}>Ver historial de turnos</Button>
            {usuario.id !== administrador?.id && (!usuario.cuentaBloqueada || usuario.doctor?.activo) &&
              <Button color="error" variant="outlined" onClick={() => { setErrorBaja(''); setConfirmarBaja(true); }}>Dar de baja usuario</Button>}
          </Stack>
          </Paper>
        </Box> : <Historial key={usuario.id} usuario={usuario} />}
      </>}
    <Dialog open={confirmarBaja} onClose={() => { if (!procesandoBaja) setConfirmarBaja(false); }}>
      <DialogTitle>Dar de baja usuario</DialogTitle>
      <DialogContent>
        <Typography>Se bloqueará el acceso de {usuario?.nombre} {usuario?.apellido}. Se conservará su historial.</Typography>
        {usuario?.doctor?.activo && <Typography sx={{ marginTop: 1 }}>También se retirará al profesional de la disponibilidad y se cancelarán sus turnos futuros pendientes.</Typography>}
        {errorBaja && <Alert severity="error" sx={{ marginTop: 2 }}>{errorBaja}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button disabled={procesandoBaja} onClick={() => setConfirmarBaja(false)}>Volver</Button>
        <Button color="error" disabled={procesandoBaja} onClick={darDeBaja}>Confirmar baja</Button>
      </DialogActions>
    </Dialog>
  </Container>;
}

function Historial({ usuario }: { usuario: UsuarioDetalleAdmin }) {
  const [perspectiva, setPerspectiva] = useState('paciente');
  const [vista, setVista] = useState('listado');
  const [estado, setEstado] = useState('todos');
  const [periodo, setPeriodo] = useState('todos');
  const [pagina, setPagina] = useState(0);
  const [rango, setRango] = useState({ desde: '', hasta: '' });
  const [datos, setDatos] = useState<{ total: number; turnos: TurnoParaDoctor[] }>({ total: 0, turnos: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const [seleccionado, setSeleccionado] = useState<TurnoParaDoctor | null>(null);
  const rangoActual = useRef('');
  const onRango = useCallback((nuevo: typeof rango) => {
    const clave = nuevo.desde + nuevo.hasta;
    if (rangoActual.current === clave) return;
    rangoActual.current = clave;
    setCargando(true); setError(''); setDatos({ total: 0, turnos: [] }); setRango(nuevo);
  }, []);
  const cambiar = (setter: (v: string) => void, v: string) => { setter(v); setPagina(0); setCargando(true); setDatos({ total: 0, turnos: [] }); setError(''); setSeleccionado(null); };
  useEffect(() => {
    if (vista === 'calendario' && !rango.desde) return;
    let vigente = true;
    const query = new URLSearchParams({ perspectiva, vista, estado, periodo, pagina: String(pagina) });
    if (vista === 'calendario') { query.set('desde', rango.desde); query.set('hasta', rango.hasta); }
    getHistorialAdmin(usuario.id, query).then(d => { if (vigente) setDatos(d); })
      .catch(e => { if (vigente) setError(e.message); }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [usuario.id, perspectiva, vista, estado, periodo, pagina, rango, intento]);
  const profesional = perspectiva === 'profesional';
  const nombre = (t: TurnoParaDoctor) => profesional ? `${t.paciente.nombre} ${t.paciente.apellido}` : nombreProfesional(t.doctor);
  return <Paper variant="outlined" sx={{ padding: { xs: 2, sm: 3 } }}>
    <Typography component="h2" variant="h6" sx={{ marginBottom: 2 }}>Historial de turnos</Typography>
    {usuario.doctor && <Tabs value={perspectiva} onChange={(_, v) => cambiar(setPerspectiva, v)} sx={{ marginBottom: 2 }}><Tab value="paciente" label="Como paciente" /><Tab value="profesional" label="Como profesional" /></Tabs>}
    <Stack spacing={2} sx={{ marginBottom: 2 }}>
      <ToggleButtonGroup
        value={vista}
        exclusive
        onChange={(_, v) => { if (v) cambiar(setVista, v); }}
        aria-label="Vista del historial"
      ><ToggleButton value="listado">Listado</ToggleButton><ToggleButton value="calendario">Calendario</ToggleButton></ToggleButtonGroup>
      <Box sx={estilos.grillaFiltros}>
        <TextField select label="Estado" value={estado} onChange={e => cambiar(setEstado, e.target.value)}><MenuItem value="todos">Todos</MenuItem>{Object.entries(estadosTurno).map(([v, n]) => <MenuItem key={v} value={v}>{n}</MenuItem>)}</TextField>
        <TextField select label="Período" value={periodo} onChange={e => cambiar(setPeriodo, e.target.value)}><MenuItem value="todos">Todos</MenuItem><MenuItem value="proximos">Próximos</MenuItem><MenuItem value="pasados">Pasados</MenuItem></TextField>
      </Box>
    </Stack>
    {cargando && <LinearProgress aria-label="Cargando historial" />}
    {error && <Alert severity="error" action={<Button onClick={() => { setError(''); setCargando(true); setIntento(i => i + 1); }}>Reintentar</Button>}>{error}</Alert>}
    {vista === 'calendario' ? <CalendarioTurnosReservados
      cargando={cargando}
      turnos={datos.turnos}
      medico={profesional}
      onRango={onRango}
      onSeleccionar={t => setSeleccionado(t as TurnoParaDoctor)}
    /> : <>
      <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}><Table aria-label="Historial de turnos"><TableHead><TableRow>{['Fecha y hora', profesional ? 'Paciente' : 'Profesional', 'Especialidad', 'Estado', 'Acciones'].map(t => <TableCell key={t}>{t}</TableCell>)}</TableRow></TableHead>
        <TableBody>{datos.turnos.map(t => <TableRow key={t.id}><TableCell>{fecha(t.fechaHoraTurno)}</TableCell><TableCell>{nombre(t)}</TableCell><TableCell>{t.especialidad ?? 'Sin registro'}</TableCell><TableCell><Chip size="small" sx={estiloEtiquetaEstadoTurno(t.estado)} label={estadosTurno[t.estado]} /></TableCell><TableCell><Button variant="outlined" sx={{ borderColor: 'primary.main' }} onClick={() => setSeleccionado(t)}>Ver detalle</Button></TableCell></TableRow>)}</TableBody></Table></TableContainer>
      <Stack spacing={2} sx={{ display: { xs: 'flex', md: 'none' }, marginTop: 2 }}>{datos.turnos.map(t => <Paper variant="outlined" key={t.id} sx={{ padding: 2 }}><Typography sx={{ fontWeight: 700 }}>{fecha(t.fechaHoraTurno)}</Typography><Chip sx={{ marginY: 1, ...estiloEtiquetaEstadoTurno(t.estado) }} size="small" label={estadosTurno[t.estado]} /><Typography>{nombre(t)}</Typography><Typography color="text.secondary">{t.especialidad ?? 'Sin registro'}</Typography><Button fullWidth variant="outlined" sx={{ marginTop: 1 }} onClick={() => setSeleccionado(t)}>Ver detalle</Button></Paper>)}</Stack>
      <TablePagination
        component="div"
        count={datos.total}
        page={pagina}
        rowsPerPage={10}
        rowsPerPageOptions={[]}
        onPageChange={(_, p) => { setPagina(p); setCargando(true); }}
        labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
        getItemAriaLabel={t => t === 'next' ? 'Página siguiente' : 'Página anterior'}
      />
    </>}
    {!cargando && !error && !datos.turnos.length && <Alert severity="info">No hay turnos para los filtros seleccionados.</Alert>}
    <Typography variant="caption" color="text.secondary">Horarios de Argentina · Consulta de solo lectura</Typography>
    <Dialog open={!!seleccionado} onClose={() => setSeleccionado(null)} fullWidth maxWidth="sm"><DialogTitle>Detalle del turno</DialogTitle><DialogContent>{seleccionado && <Stack spacing={2} sx={{ paddingTop: 1 }}>
      <Typography>Fecha y hora: {fecha(seleccionado.fechaHoraTurno)}</Typography><Typography>Paciente: {seleccionado.paciente.nombre} {seleccionado.paciente.apellido}</Typography><Typography>Profesional: {seleccionado.doctor.nombre} {seleccionado.doctor.apellido}</Typography>
      <Typography>Especialidad: {seleccionado.especialidad ?? 'Sin registro'}</Typography>
      <Typography>Duración: {seleccionado.duracionTurnoMinutos ? `${seleccionado.duracionTurnoMinutos} minutos` : 'Sin registro'}</Typography><Typography>Obra social: {seleccionado.obraSocial?.nombre ?? 'Sin obra social'}</Typography>
      <Typography>Estado: {estadosTurno[seleccionado.estado]}</Typography><Typography>Fecha y hora de reserva: {fecha(seleccionado.fechaHoraEmision)}</Typography>
      {seleccionado.fechaHoraCancelacion && <Typography>Cancelado: {fecha(seleccionado.fechaHoraCancelacion)}</Typography>}
      {(seleccionado.motivoCancelacion || seleccionado.motivoCancelacionPreestablecido) && <Alert severity="info">Motivo: {[seleccionado.motivoCancelacionPreestablecido?.descripcion, seleccionado.motivoCancelacion].filter(Boolean).join(' · ')}</Alert>}
    </Stack>}</DialogContent><DialogActions><Button onClick={() => setSeleccionado(null)}>Cerrar</Button></DialogActions></Dialog>
  </Paper>;
}
