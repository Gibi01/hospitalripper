import { useState, type FormEvent } from 'react';
import { Alert, Button, Container, Link, Paper, Stack, TextField, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EncabezadoPagina from '../../Componentes/comunes/EncabezadoPagina';
import { api } from '../../Servicios/http/api';
import { primeraMayuscula } from '../../Utilidades/nombreCatalogo';

const LIMITE_MENSAJE = 500;
const formularioVacio = { nombre: '', email: '', mensaje: '' };

function formatearNombre(valor: string): string {
  return primeraMayuscula(valor.normalize('NFC').replace(/[^\p{L}\p{M} ]/gu, '').trimStart()).slice(0, 80);
}

export default function Contacto() {
  const [datos, setDatos] = useState(formularioVacio);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;

    setEnviando(true);
    setEnviado(false);
    setError('');

    try {
      await api.post<void>('/contacto', datos);
      setDatos(formularioVacio);
      setEnviado(true);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No pudimos enviar el mensaje. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  function actualizar(campo: keyof typeof formularioVacio, valor: string) {
    setDatos(anteriores => ({ ...anteriores, [campo]: valor }));
  }

  return (
    <Container maxWidth="md" sx={{ paddingY: 4 }}>
      <EncabezadoPagina>
        <Typography component="h1" variant="h4">Contacto</Typography>
        <Typography>Recibiremos tu mensaje e intentaremos responderte lo antes posible.</Typography>
      </EncabezadoPagina>
      <Paper variant="outlined" sx={{ padding: { xs: 2, sm: 3 } }}>
        <Stack component="form" spacing={2} onSubmit={enviar}>
          {enviado && <Alert severity="success">Tu mensaje se envió correctamente.</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          <Stack
            component="fieldset"
            disabled={enviando}
            spacing={2}
            sx={{ minWidth: 0, margin: 0, padding: 0, border: 0 }}
          >
            <TextField name="nombre" label="Nombre" autoComplete="given-name" required
              value={datos.nombre} onChange={evento => actualizar('nombre', formatearNombre(evento.target.value))} />
            <TextField name="email" label="Correo electrónico" type="email" autoComplete="email" required
              value={datos.email} onChange={evento => actualizar('email', evento.target.value)}
              slotProps={{ htmlInput: { maxLength: 254 } }} />
            <TextField name="mensaje" label="Mensaje" multiline minRows={4} required
              value={datos.mensaje} onChange={evento => actualizar('mensaje', evento.target.value.slice(0, LIMITE_MENSAJE))}
              helperText={`${datos.mensaje.length}/${LIMITE_MENSAJE} caracteres. Evitá incluir datos médicos o documentos personales.`}
              slotProps={{ htmlInput: { maxLength: LIMITE_MENSAJE } }} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Usamos estos datos para responder tu consulta. Consultá nuestra{' '}
            <Link component={RouterLink} to="/privacidad">política de privacidad</Link>.
          </Typography>
          <Button type="submit" variant="contained" disabled={enviando}
            sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}>
            {enviando ? 'Enviando…' : 'Enviar mensaje'}
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
