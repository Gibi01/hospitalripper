import { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import { nombreProfesional, type Doctor } from '../../Tipos/dominio';

const estilos = {
  descripcion: {
    gridColumn: 1,
    paddingX: 2,
    paddingBottom: 2,
    minWidth: 0,
  },
  tarjeta: {
    display: "grid",
    gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) auto" },
    alignItems: "center",
    backgroundColor: "primary.light",
    borderRadius: 2,
  },
  identidadDoctor: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  avatar: {
    backgroundColor: "primary.main",
    width: 64,
    height: 64,
  },
  accionesTarjeta: {
    paddingX: 2,
    paddingTop: { xs: 0, sm: 1 },
    gridColumn: { xs: 1, sm: 2 },
    gridRow: { sm: 1 },
  },
  reservarTurno: {
    width: { xs: '100%', sm: 'auto' },
    marginLeft: { sm: 'auto' },
    "@media (hover: hover)": {
      "&:hover": {
        backgroundColor: "primary.dark",
      },
    },
    "&.Mui-focusVisible": {
      outline: "3px solid",
      outlineColor: "info.main",
      outlineOffset: 2,
    },
  },
};

const LIMITE_DESCRIPCION = 125;

function DescripcionCatalogo({ descripcion }: { descripcion: string }) {
  const [expandida, setExpandida] = useState(false);
  const caracteres = Array.from(descripcion);
  const tieneMas = caracteres.length > LIMITE_DESCRIPCION;

  return (
    <Box sx={estilos.descripcion}>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
      >
        {tieneMas && !expandida ? `${caracteres.slice(0, LIMITE_DESCRIPCION).join('')}…` : descripcion}
      </Typography>
      {tieneMas && (
        <Button aria-expanded={expandida} size="small" onClick={() => setExpandida(actual => !actual)}
          sx={{ paddingX: 0, minHeight: 40 }}>
          {expandida ? 'Ver menos' : 'Ver más...'}
        </Button>
      )}
    </Box>
  );
}

interface TarjetaDoctorCatalogoProps {
  doctor: Doctor;
  onReservar: () => void;
}

export default function TarjetaDoctorCatalogo({ doctor, onReservar }: TarjetaDoctorCatalogoProps) {
  return (
    <Card elevation={0} sx={estilos.tarjeta}>
        <CardContent sx={estilos.identidadDoctor}>
          <Avatar src={doctor.foto ?? undefined} alt={`${doctor.nombre} ${doctor.apellido}`} sx={estilos.avatar}>
            <PersonIcon />
          </Avatar>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="h6" component="div">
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
                  sx={{ marginBottom: 1 }}
                />
              ))}
            </Stack>
          </Box>
        </CardContent>
      {doctor.descripcion && <DescripcionCatalogo descripcion={doctor.descripcion} />}
      <CardActions sx={estilos.accionesTarjeta}>
        <Button
          variant="contained"
          sx={estilos.reservarTurno}
          size="small"
          startIcon={<EventAvailableIcon />}
          aria-label={`Reservar turno con ${nombreProfesional(doctor)}`}
          onClick={onReservar}
        >
          Reservar turno
        </Button>
      </CardActions>
    </Card>
  );
}
