import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../../shared/http/errores.js';
import { orm } from '../../../shared/db/orm.js';
import { parsearIdNumerico } from '../../../shared/http/validacion.js';
import { Agenda } from '../../agenda/agenda.entidad.js';
import { bloquearDoctor, recuperarDuraciones } from '../../agenda/agenda.servicio.js';
import { fechaLocal, generarIntervalos } from '../../agenda/horarios.js';
import { ObraSocial } from '../../obraSocial/obraSocial.entidad.js';
import { Usuario } from '../../usuarios/usuario.entidad.js';
import { buscarHorariosDisponibles } from '../disponibilidad/buscarHorariosDisponibles.js';
import { Turno } from '../turno.entidad.js';

interface DatosReserva {
  matricula: number;
  especialidadId: number;
  fechaHoraTurno: Date;
  obraSocialId: unknown;
  pacienteId: Usuario['id'];
  primeraConsulta: boolean;
}

export async function reservarTurno({
  matricula,
  especialidadId,
  fechaHoraTurno,
  obraSocialId,
  pacienteId,
  primeraConsulta,
}: DatosReserva): Promise<Turno> {
  if (fechaHoraTurno.getTime() < Date.now()) {
    throw new BadRequestError('No se puede reservar un turno en el pasado');
  }

  return orm.em.fork().transactional(async tx => {
    const doctor = await bloquearDoctor(tx, matricula);
    if (!doctor.activo) {
      throw new NotFoundError('Doctor no encontrado');
    }

    await tx.populate(doctor, ['usuario', 'especialidades']);
    if (doctor.usuario.id === pacienteId) {
      throw new ForbiddenError('No podés reservar un turno con vos mismo');
    }

    const especialidad = doctor.especialidades.getItems().find(
      especialidadDoctor => especialidadDoctor.idEspecialidad === especialidadId,
    );
    if (!especialidad) {
      throw new BadRequestError('El profesional no atiende esa especialidad');
    }

    await recuperarDuraciones(tx, doctor);
    await tx.flush();

    const diaDelTurno = fechaLocal(fechaHoraTurno);
    const bloques = await tx.find(Agenda, { doctor, fecha: { $ne: null } });
    const horario = generarIntervalos(bloques, diaDelTurno).find(
      intervalo => +intervalo.inicio === +fechaHoraTurno,
    );
    if (!horario) {
      throw new BadRequestError('Ese horario no corresponde a la agenda del doctor');
    }

    const horariosDisponibles = await buscarHorariosDisponibles(doctor, diaDelTurno, tx);
    if (!horariosDisponibles.some(inicio => +inicio === +fechaHoraTurno)) {
      throw new ConflictError('Ese horario acaba de reservarse o ya no está disponible');
    }

    const usuario = await tx.findOneOrFail(Usuario, { id: pacienteId });
    const obraSocial = obraSocialId == null
      ? undefined
      : await tx.findOneOrFail(ObraSocial, { id: parsearIdNumerico(String(obraSocialId)) });

    const turno = tx.create(Turno, {
      usuario,
      doctor,
      obraSocial,
      fechaHoraEmision: new Date(),
      fechaHoraTurno,
      especialidad: especialidad.descripcionEsp,
      especialidadId,
      duracionTurnoMinutos: horario.duracion,
      estado: 'pendiente',
      primeraConsulta,
    });

    await tx.flush();
    return turno;
  });
}
