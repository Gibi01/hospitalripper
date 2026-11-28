import { Router } from 'express';
import {
  consultarDisponibilidadDiariaDoctor,
  consultarDisponibilidadDiariaEspecialidad,
  consultarDisponibilidadMensualDoctor,
  consultarDisponibilidadMensualEspecialidad,
} from './disponibilidad/disponibilidad.controlador.js';
import {
  sanitizeTurnoInput,
  validarTurnoCreacion,
  sanitizeCancelacionInput,
  crearReserva,
  misTurnos,
  turnosQueAtiendo,
  findOne,
  cancelar,
  marcarAsistido,
} from './turno.controlador.js';
import { verificarSesion, autorizarRoles } from '../../shared/middlewares/auth.middleware.js';

export const turnoRouter = Router();

// Disponibilidad: se puede explorar sin estar logueado
turnoRouter.get('/disponibilidad', consultarDisponibilidadDiariaDoctor);
turnoRouter.get('/disponibilidad-especialidad', consultarDisponibilidadDiariaEspecialidad);
turnoRouter.get('/disponibilidad-mes', consultarDisponibilidadMensualDoctor);
turnoRouter.get('/disponibilidad-mes-especialidad', consultarDisponibilidadMensualEspecialidad);
// Resto de las rutas requieren autenticación
turnoRouter.get('/mios', verificarSesion, misTurnos);
turnoRouter.get('/atiendo', verificarSesion, autorizarRoles('doctor'), turnosQueAtiendo);
turnoRouter.post('/', verificarSesion, sanitizeTurnoInput, validarTurnoCreacion, crearReserva);
turnoRouter.patch('/:id/cancelar', verificarSesion, sanitizeCancelacionInput, cancelar);
turnoRouter.patch('/:id/asistio', verificarSesion, autorizarRoles('doctor'), marcarAsistido);
turnoRouter.get('/:id', verificarSesion, findOne);

export default turnoRouter;
