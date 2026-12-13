import { Entity, PrimaryKey, Property, ManyToOne, OptionalProps } from '@mikro-orm/core';
import { Doctor } from '../doctor/doctor.entidad.js';

// Disponibilidad por fecha. Los bloques semanales anteriores se conservan para recuperar duraciones.
@Entity()
export class Agenda {
  [OptionalProps]?: 'terminaDiaSiguiente';
  @PrimaryKey()
  id!: number;

  @ManyToOne(() => Doctor)
  doctor!: Doctor;

  @Property()
  diaSemana!: number; // 0 = domingo ... 6 = sábado

  @Property({ columnType: 'date', nullable: true })
  fecha?: string;

  @Property()
  horaInicio!: string; // "HH:MM"

  @Property()
  horaFin!: string; // "HH:MM"

  @Property()
  duracionTurnoMinutos!: number;

  @Property({ default: false })
  terminaDiaSiguiente: boolean = false;
}
