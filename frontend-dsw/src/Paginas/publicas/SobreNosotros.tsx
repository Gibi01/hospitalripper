import { Box, Container, Paper, Stack, Typography } from '@mui/material';
import HearingOutlined from '@mui/icons-material/HearingOutlined';
import ChatBubbleOutlined from '@mui/icons-material/ChatBubbleOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import './paginas-institucionales.css';

const hitos = [
  {
    anio: '1987',
    titulo: 'Un consultorio de barrio',
    texto: 'Un grupo de médicos y enfermeros abrió un consultorio en el centro de Rosario. Las primeras consultas fueron de clínica médica y pediatría.',
    imagen: 'historia-1987.webp',
    descripcion: 'Sam, vestido de médico, escribe en una historia clínica en el consultorio original.',
  },
  {
    anio: '2004',
    titulo: 'Más especialidades',
    texto: 'El equipo sumó cardiología, traumatología y un servicio de diagnóstico. Así, los pacientes pudieron continuar sus estudios y consultas en el mismo centro.',
    imagen: 'historia-2004.webp',
    descripcion: 'Mistral y otra médica revisan un estudio en la sala de diagnóstico.',
  },
  {
    anio: '2020',
    titulo: 'Una agenda más accesible',
    texto: 'El hospital incorporó la reserva en línea para que cada persona pudiera consultar horarios y elegir con quién atenderse.',
    imagen: 'historia-2020.webp',
    descripcion: 'Monsoon consulta un calendario de turnos en un teléfono.',
  },
];

const principios = [
  { titulo: 'Escuchar', texto: 'Damos tiempo para que cada persona pueda contar qué le pasa y hacer sus preguntas.', Icono: HearingOutlined },
  { titulo: 'Explicar con claridad', texto: 'Contamos qué puede esperar el paciente de su consulta y cuáles son los próximos pasos.', Icono: ChatBubbleOutlined },
  { titulo: 'Acompañar', texto: 'Coordinamos el seguimiento cuando intervienen varias especialidades.', Icono: GroupsOutlined },
];

export default function SobreNosotros() {
  return (
    <Container maxWidth="lg" sx={{ paddingY: { xs: 3, md: 5 } }}>
      <Stack spacing={{ xs: 5, md: 7 }}>
        <Box component="header">
          <Box className="institucional-portada">
            <Box className="institucional-portada-texto">
              <Typography component="h1" className="institucional-titulo institucional-subrayado" variant="inherit">
                Sobre nosotros
              </Typography>
              <Typography component="p" variant="h5" sx={{ marginY: 2, fontWeight: 700 }}>
                De un consultorio de barrio a un hospital
              </Typography>
              <Typography>
                El Hospital Ripper nació en Rosario con el propósito de acercar la atención médica a las familias y acompañarlas a lo largo de su vida.
              </Typography>
              <Typography variant="body2" sx={{ color: 'primary.light', marginTop: 2.5 }}>
                Historia ficticia · Demo universitaria
              </Typography>
            </Box>
            <Box className="institucional-portada-imagen">
              <img
                className="institucional-imagen"
                src="/images/primer-consultorio.webp"
                alt="El senador Armstrong, vestido de médico, en la entrada del primer consultorio."
                width={1080}
                height={720}
                fetchPriority="high"
              />
            </Box>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ marginTop: 1, marginLeft: { md: '47.5%' } }}>
            El primer consultorio · Rosario, 1987
          </Typography>
        </Box>

        <Box component="section" aria-labelledby="historia-hospital">
          <Typography id="historia-hospital" component="h2" variant="inherit" className="institucional-encabezado institucional-subrayado" sx={{ marginBottom: 3 }}>
            Nuestra historia
          </Typography>
          <ol className="institucional-timeline">
            {hitos.map(({ anio, titulo, texto, imagen, descripcion }) => (
              <li className="institucional-hito" key={anio}>
                <Typography sx={{ lineHeight: '30px', fontSize: '1.8rem', fontWeight: 800, textAlign: { md: 'center' }, marginBottom: { xs: 1.5, md: '44px' } }}>
                  <time dateTime={anio}>{anio}</time>
                </Typography>
                <span className="institucional-nodo" aria-hidden="true" />
                <div className="institucional-hito-foto">
                  <img className="institucional-imagen" src={`/images/${imagen}`} alt={descripcion} width={720} height={480} loading="lazy" />
                </div>
                <Typography component="h3" variant="h6" sx={{ fontWeight: 750, marginY: 1 }}>{titulo}</Typography>
                <Typography color="text.secondary">{texto}</Typography>
              </li>
            ))}
          </ol>
        </Box>

        <Box component="section" aria-labelledby="filosofia-hospital">
          <Typography id="filosofia-hospital" component="h2" variant="inherit" className="institucional-encabezado institucional-subrayado" sx={{ marginBottom: 3 }}>
            Nuestra filosofía
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
            {principios.map(({ titulo, texto, Icono }) => (
              <Paper key={titulo} variant="outlined" sx={{ padding: 3 }}>
                <Box sx={{ display: 'grid', placeItems: 'center', width: 52, height: 52, borderRadius: '50%', bgcolor: 'primary.light', marginBottom: 1 }}>
                  <Icono color="primary" />
                </Box>
                <Typography component="h3" variant="h6" gutterBottom sx={{ fontWeight: 750 }}>{titulo}</Typography>
                <Typography color="text.secondary">{texto}</Typography>
              </Paper>
            ))}
          </Box>
        </Box>
      </Stack>
    </Container>
  );
}
