import type { Doctor } from '../doctor/doctor.entidad.js';

// datos publicos del doctor que se embeben en un turno
export function serializarDoctorPublico(doctor: Doctor) {
  const usuario = doctor.usuario;
  const especialidades = doctor.especialidades?.isInitialized() ? doctor.especialidades.getItems() : [];
  return {
    matricula: doctor.matricula,
    nombre: usuario?.nombre,
    apellido: usuario?.apellido,
    tratamiento: doctor.tratamiento ?? null,
    foto: usuario?.foto ?? null,
    especialidades: especialidades.map((e) => ({
      idEspecialidad: e.idEspecialidad,
      descripcionEsp: e.descripcionEsp,
    })),
  };
}
