import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import MarcoAcceso from '../../Componentes/navegacion/MarcoAcceso';
import { authClient } from '../../Servicios/autenticacion/authClient';

export default function RecuperarPassword() {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token');
  return <FormularioRecuperacion key={token} token={token} />;
}

type EstadoEnlace = 'verificando' | 'vigente' | 'invalido' | 'error';

function FormularioRecuperacion({ token }: { token: string | null }) {
  const [estadoEnlace, setEstadoEnlace] = useState<EstadoEnlace>(token ? 'verificando' : 'vigente');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [completado, setCompletado] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    const controlador = new AbortController();

    async function verificar() {
      try {
        const respuesta = await authClient.$fetch<{ valido: boolean }>('/verificar-enlace-recuperacion', {
          method: 'POST',
          body: { token },
          signal: controlador.signal,
        });
        if (controlador.signal.aborted) return;
        const valido = respuesta.data?.valido;
        setEstadoEnlace(valido === true ? 'vigente' : valido === false ? 'invalido' : 'error');
      } catch {
        if (!controlador.signal.aborted) setEstadoEnlace('error');
      }
    }

    void verificar();
    return () => controlador.abort();
  }, [token]);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (estadoEnlace !== 'vigente') return;
    setError('');
    if (token && password !== confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setEnviando(true);
    try {
      const respuesta = token
        ? await authClient.resetPassword({ token, newPassword: password })
        : await authClient.requestPasswordReset({ email: email.trim() });

      if (respuesta.error) {
        if (respuesta.error.code === 'INVALID_TOKEN') {
          setEstadoEnlace('invalido');
        } else if (respuesta.error.code === 'RESET_PASSWORD_DISABLED') {
          setError('La recuperación por correo no está disponible en este momento.');
        } else {
          setError('No pudimos completar la solicitud. Probá de nuevo en unos minutos.');
        }
        return;
      }
      setCompletado(true);
    } catch {
      setError('No pudimos conectarnos. Probá de nuevo en unos minutos.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <MarcoAcceso>
      <EncabezadoPagina>
        <Typography variant="h4" component="h1">
          {token && estadoEnlace === 'vigente' ? 'Elegí una contraseña nueva' : 'Recuperar contraseña'}
        </Typography>
      </EncabezadoPagina>
      <Stack spacing={2}>
        {estadoEnlace === 'verificando' && <Typography role="status">Verificando el enlace…</Typography>}
        {estadoEnlace === 'invalido' && (
          <Alert severity="warning">Este enlace venció o ya fue usado. Solicitá uno nuevo.</Alert>
        )}
        {estadoEnlace === 'error' && (
          <Alert severity="error">No pudimos verificar el enlace. Recargá la página o solicitá otro.</Alert>
        )}
        {completado && (
          <Alert severity="success">
            {token
              ? 'Tu contraseña se actualizó. Ya podés iniciar sesión.'
              : 'Si hay una cuenta asociada a ese correo, te enviaremos un enlace para recuperar tu contraseña.'}
          </Alert>
        )}
        {!completado && estadoEnlace === 'vigente' && (
          <Stack component="form" spacing={2} onSubmit={enviar}>
            {error && <Alert severity="error">{error}</Alert>}
            {token ? (
              <>
                <TextField label="Nueva contraseña" type="password" autoComplete="new-password" required
                  helperText="Usá al menos 8 caracteres." value={password}
                  onChange={event => setPassword(event.target.value)}
                  slotProps={{ htmlInput: { minLength: 8 } }} />
                <TextField label="Confirmá la contraseña" type="password" autoComplete="new-password" required
                  value={confirmacion} onChange={event => setConfirmacion(event.target.value)}
                  slotProps={{ htmlInput: { minLength: 8 } }} />
              </>
            ) : (
              <TextField label="Correo electrónico" type="email" autoComplete="email" required
                value={email} onChange={event => setEmail(event.target.value)} />
            )}
            <Button type="submit" variant="contained" disabled={enviando}>
              {enviando ? 'Procesando…' : token ? 'Guardar contraseña' : 'Enviar enlace'}
            </Button>
          </Stack>
        )}
        {token && !completado && estadoEnlace !== 'verificando' && (
          <Button component={RouterLink} to="/recuperar-password" variant={estadoEnlace === 'vigente' ? 'text' : 'contained'}>
            Solicitar otro enlace
          </Button>
        )}
        <Link component={RouterLink} to="/login">Volver a iniciar sesión</Link>
      </Stack>
    </MarcoAcceso>
  );
}
