import { Router } from 'express';
import {
  sanitizeDoctorAlta,
  sanitizeDoctorEdicion,
  validarDoctorCreacion,
  listarDoctores,
  obtenerDoctorPorMatricula,
  obtenerMisDatosDoctor,
  actualizarMiDescripcion,
  actualizarMisEspecialidades,
  registrarDoctor,
  actualizarDoctor,
  darDeBajaDoctor,
} from './doctor.controlador.js';
import { verificarSesion, autorizarRoles, intentarVerificarSesion } from '../../shared/auth/auth.middleware.js';

export const doctorRouter = Router();

doctorRouter.get('/', intentarVerificarSesion, listarDoctores);
doctorRouter.get('/mios', verificarSesion, autorizarRoles('doctor'), obtenerMisDatosDoctor);
doctorRouter.patch('/mios/descripcion', verificarSesion, autorizarRoles('doctor'), actualizarMiDescripcion);
doctorRouter.patch('/mios/especialidades', verificarSesion, autorizarRoles('doctor'), actualizarMisEspecialidades);
doctorRouter.get('/:matricula', intentarVerificarSesion, obtenerDoctorPorMatricula);
doctorRouter.post('/', verificarSesion, autorizarRoles('admin'), sanitizeDoctorAlta, validarDoctorCreacion, registrarDoctor);
doctorRouter.put('/:matricula', verificarSesion, autorizarRoles('admin'), sanitizeDoctorEdicion, actualizarDoctor);
doctorRouter.patch('/:matricula', verificarSesion, autorizarRoles('admin'), sanitizeDoctorEdicion, actualizarDoctor);
doctorRouter.delete('/:matricula', verificarSesion, autorizarRoles('admin'), darDeBajaDoctor);

export default doctorRouter;
