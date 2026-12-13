import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Card, CardActionArea,
  Container, Skeleton, Stack, Typography,
} from '@mui/material';
import ChevronRight from '@mui/icons-material/ChevronRight';
import ArrowForward from '@mui/icons-material/ArrowForward';
import ExpandMore from '@mui/icons-material/ExpandMore';
import IconoEspecialidad from '../../Componentes/especialidades/IconoEspecialidad';
import { getEspecialidades } from '../../Servicios/catalogos/especialidadesService';
import { getDoctores } from '../../Servicios/doctores/doctoresService';
import type { Especialidad } from '../../Tipos/dominio';
import { colores } from '../../tema';
import './paginas-institucionales.css';

const pasos = [
  'Elegí un profesional',
  'Seleccioná un horario',
  'Confirmá tu turno',
];

const preguntas = [
  {
    id: 'cancelar',
    titulo: '¿Cómo cancelo un turno?',
    respuesta: 'Entrá a Mis turnos, abrí el detalle de un turno pendiente y elegí Cancelar turno. Podés hacerlo antes de la hora de inicio.',
  },
  {
    id: 'primera-consulta',
    titulo: '¿Qué significa primera consulta?',
    respuesta: 'Elegí Sí si nunca te atendiste con ese profesional, aunque hayas reservado con otro médico del hospital.',
  },
  {
    id: 'horarios',
    titulo: '¿Qué hago si no hay horarios?',
    respuesta: 'Probá otra fecha u otro profesional de la misma especialidad. Podés volver a consultar cuando se publiquen nuevos horarios.',
  },
];

function AccesosEspecialidad() {
  const [especialidades, setEspecialidades] = useState<Especialidad[] | null>(null);

  useEffect(() => {
    const consulta = new AbortController();
    Promise.all([getEspecialidades(true), getDoctores({ conAgenda: true }, consulta.signal)])
      .then(([catalogo, doctores]) => {
        if (consulta.signal.aborted) return;
        const ids = new Set(doctores.flatMap(doctor => (doctor.especialidades ?? []).map(esp => esp.idEspecialidad)));
        const disponibles = catalogo.filter(esp => ids.has(esp.idEspecialidad))
          .sort((a, b) => a.descripcionEsp.localeCompare(b.descripcionEsp, 'es-AR'));
        setEspecialidades(disponibles.slice(0, 3));
      })
      .catch(() => { if (!consulta.signal.aborted) setEspecialidades([]); });

    return () => consulta.abort();
  }, []);

  if (especialidades?.length === 0) return null;

  return (
    <Box component="section" aria-labelledby="inicio-especialidades" aria-busy={especialidades === null}>
      <Typography id="inicio-especialidades" component="h2" variant="inherit" className="institucional-encabezado institucional-subrayado" sx={{ marginBottom: 3 }}>
        Buscá por especialidad
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
        {especialidades === null
          ? pasos.map(paso => <Skeleton key={paso} variant="rounded" height={84} />)
          : especialidades.map(({ idEspecialidad, descripcionEsp, icono }) => (
            <Card key={idEspecialidad} variant="outlined">
              <CardActionArea
                component={RouterLink}
                to={`/doctores?especialidadId=${idEspecialidad}`}
                sx={{ display: 'flex', justifyContent: 'flex-start', gap: 1.5, minHeight: 84, height: '100%', padding: 2 }}
              >
                <IconoEspecialidad icono={icono} />
                <Typography sx={{ fontWeight: 700, flex: 1, overflowWrap: 'anywhere' }}>{descripcionEsp}</Typography>
                <ChevronRight color="secondary" />
              </CardActionArea>
            </Card>
          ))}
      </Box>
    </Box>
  );
}

export default function Inicio() {
  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: 3, md: 5 } }}>
      <Stack spacing={{ xs: 5, md: 6 }}>
        <Box component="section" className="institucional-portada" aria-labelledby="inicio-titulo">
          <Box className="institucional-portada-texto">
            <Typography id="inicio-titulo" component="h1" variant="inherit" className="institucional-titulo">
              Tu próxima consulta, más <span className="institucional-palabra-destacada">simple.</span>
            </Typography>
            <Typography sx={{ marginY: 2.5, color: 'primary.light' }}>
              Explorá la reserva online en esta demo universitaria. Los turnos son simulados y no brindan atención médica.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexWrap: 'wrap', rowGap: 1.5 }}>
              <Button
                component={RouterLink}
                to="/doctores"
                variant="contained"
                sx={{ bgcolor: 'primary.light', color: 'primary.dark', '&:hover': { bgcolor: 'common.white' } }}
              >
                Reservar un turno
              </Button>
              <Button component={RouterLink} to="/mis-turnos?pendientes=1" variant="outlined"
                sx={{ color: 'common.white', borderColor: 'common.white', '&:hover': { borderColor: 'common.white', bgcolor: 'rgb(255 255 255 / 12%)' } }}>
                Ver mis turnos
              </Button>
            </Stack>
          </Box>
          <Box className="institucional-portada-imagen">
            <img
              className="institucional-imagen"
              src="/images/inicio-raiden-doctor.png"
              alt="Raiden vestido de médico atiende a un paciente en el consultorio"
              width={1536}
              height={1024}
              fetchPriority="high"
            />
          </Box>
        </Box>

        <AccesosEspecialidad />

        <Box component="section" aria-labelledby="inicio-pasos" sx={{ bgcolor: colores.grafitoClaro, padding: { xs: 2.5, md: 3 }, borderRadius: 3 }}>
          <Typography id="inicio-pasos" component="h2" variant="inherit" className="institucional-encabezado institucional-subrayado" sx={{ marginBottom: 3 }}>
            Reservá en 3 pasos
          </Typography>
          <Box component="ol" sx={{
            margin: 0, padding: { xs: 2, md: 2.5 }, listStyle: 'none', bgcolor: 'background.paper', borderRadius: 2,
            display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: '32px',
          }}>
            {pasos.map((paso, i) => (
              <Stack component="li" key={paso} direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'center', position: 'relative' }}>
                <Box component="span" aria-hidden="true" sx={{
                  bgcolor: 'primary.light', color: 'secondary.main', borderRadius: '50%', width: 44, height: 44,
                  flexShrink: 0, display: 'grid', placeItems: 'center', fontSize: '1.3rem', fontWeight: 800,
                }}>
                  {i + 1}
                </Box>
                <Typography sx={{ fontWeight: 750 }}>{paso}</Typography>
                {i < pasos.length - 1 && (
                  <ArrowForward aria-hidden="true" color="primary" sx={{
                    position: 'absolute', fontSize: 24,
                    left: { xs: 'calc(50% - 12px)', md: 'auto' }, right: { md: -28 },
                    top: { md: 'calc(50% - 12px)' }, bottom: { xs: -28, md: 'auto' },
                    transform: { xs: 'rotate(90deg)', md: 'none' },
                    '& path': { stroke: 'currentColor', strokeWidth: 1.25, strokeLinejoin: 'round' },
                  }} />
                )}
              </Stack>
            ))}
          </Box>
        </Box>

        <Box component="section" aria-labelledby="inicio-preguntas">
          <Typography id="inicio-preguntas" component="h2" variant="inherit" className="institucional-encabezado institucional-subrayado" sx={{ marginBottom: 3 }}>
            Preguntas frecuentes
          </Typography>
          <Stack spacing={1}>
            {preguntas.map(({ id, titulo, respuesta }) => (
              <Accordion key={id} disableGutters variant="outlined" sx={{ borderRadius: 2, '&::before': { display: 'none' } }}>
                <AccordionSummary id={`pregunta-${id}`} aria-controls={`respuesta-${id}`} expandIcon={<ExpandMore />}>
                  <Typography sx={{ fontWeight: 700 }}>{titulo}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography color="text.secondary">{respuesta}</Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>
        </Box>

        <Box component="section" className="institucional-historia-enlace" aria-labelledby="inicio-historia">
          <Box className="institucional-portada-imagen">
            <img
              className="institucional-imagen"
              src="/images/historia-inicio.webp"
              alt="Sundowner, vestido de médico, en la entrada del hospital ficticio."
              width={900}
              height={600}
              loading="lazy"
            />
          </Box>
          <Box className="institucional-historia-texto">
            <Typography id="inicio-historia" component="h2" className="institucional-encabezado institucional-subrayado" variant="inherit" sx={{ color: 'common.white', marginBottom: 2 }}>
              Conocé nuestra historia
            </Typography>
            <Typography sx={{ color: 'primary.light', marginBottom: 1.5 }}>
              Todo empezó en un consultorio de barrio en Rosario.
            </Typography>
            <Button component={RouterLink} to="/sobre-nosotros" endIcon={<ChevronRight />} sx={{ color: 'common.white', paddingInline: 0 }}>
              Sobre nosotros
            </Button>
          </Box>
        </Box>
      </Stack>
    </Container>
  );
}
