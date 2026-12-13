import { Box, Stack, Typography } from '@mui/material';

function horaLegible(minutos: number): string {
  const hora = String(Math.floor((minutos % 1440) / 60)).padStart(2, '0');
  const minuto = String(minutos % 60).padStart(2, '0');
  const dias = Math.floor(minutos / 1440);
  const cambioDia = dias > 0 ? ` (+${dias} ${dias === 1 ? 'día' : 'días'})` : '';
  return `${hora}:${minuto}${cambioDia}`;
}

export default function VistaPreviaBloque({ inicio, total, duracion }: { inicio: number; total: number; duracion: number }) {
  const completos = Math.floor(total / duracion);
  const sobrante = total % duracion;
  const minutosOcupados = total - sobrante;
  const finUltimo = horaLegible(inicio + minutosOcupados);
  const finSiguiente = horaLegible(inicio + minutosOcupados + duracion);
  const porcentaje = minutosOcupados / total * 100;

  let resumen = 'No entra ningún turno completo.';
  if (completos === 1) resumen = `Entra 1 turno completo de ${duracion} min y termina a las ${finUltimo}.`;
  if (completos > 1) resumen = `Entran ${completos} turnos completos de ${duracion} min. El último termina a las ${finUltimo}.`;

  return (
    <Stack component="section" aria-label="Vista previa de turnos" spacing={0.75}>
      <Typography variant="subtitle2">Vista previa de turnos</Typography>
      <Box aria-hidden="true" sx={{ display: 'flex', height: 22, overflow: 'hidden', border: 1, borderColor: 'divider', borderRadius: 1 }}>
        {completos > 0 && (
          <Box sx={{
            width: `${porcentaje}%`,
            backgroundColor: 'primary.main',
            backgroundImage: completos > 1
              ? 'linear-gradient(to right, transparent calc(100% - min(1px, 12%)), rgb(255 255 255 / 50%) 0)'
              : undefined,
            backgroundSize: `${100 / completos}% 100%`,
          }} />
        )}
        {sobrante > 0 && (
          <Box sx={theme => ({
            flexGrow: 1,
            backgroundColor: 'error.light',
            borderLeft: completos > 0 ? `2px dashed ${theme.palette.error.main}` : 0,
            backgroundImage: `repeating-linear-gradient(135deg, transparent 0 5px, ${theme.palette.error.main} 5px 6px)`,
          })} />
        )}
      </Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Typography variant="caption" color="text.secondary">Inicio · {horaLegible(inicio)}</Typography>
        <Typography variant="caption" color="text.secondary">Fin · {horaLegible(inicio + total)}</Typography>
      </Stack>
      <Box aria-live="polite">
        <Typography variant="body2">{resumen}</Typography>
        {sobrante > 0 && (
          <Typography variant="body2" color="error.main">
            {completos > 0 ? `Sobran ${sobrante} min. Otro turno` : 'El primer turno'} terminaría a las {finSiguiente}, {duracion - sobrante} min después del fin del bloque.
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
