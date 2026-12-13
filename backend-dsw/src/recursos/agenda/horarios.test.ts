import { describe, expect, it } from 'vitest';
import { validarBloques, generarIntervalos, seSuperponen } from './horarios.js';

const bloque = { diaSemana: 1, fecha: '2026-11-02', horaInicio: '22:00', horaFin: '02:00', terminaDiaSiguiente: true, duracionTurnoMinutos: 30 };
describe('Disponibilidad por fecha', () => {
  it('continúa un bloque nocturno al día siguiente', () => {
    const slots = generarIntervalos([bloque], '2026-11-03');
    expect(slots).toHaveLength(4);
    expect(slots[0].inicio.toISOString()).toBe('2026-11-03T03:00:00.000Z');
  });
  it('detecta superposiciones entre domingo y lunes', () => {
    expect(() => validarBloques([{ ...bloque, fecha: '2026-11-01' }, { ...bloque, horaInicio: '01:00', horaFin: '03:00', terminaDiaSiguiente: false }])).toThrow(/superponen/);
  });
  it('permite bloques consecutivos', () => {
    expect(() => validarBloques([bloque, { ...bloque, fecha: '2026-11-03', horaInicio: '02:00', horaFin: '03:00', terminaDiaSiguiente: false }])).not.toThrow();
  });
  it('rechaza intervalos incompletos y campos vacíos', () => {
    expect(() => validarBloques([{ ...bloque, horaFin: '02:10' }])).toThrow();
    expect(() => validarBloques([{ ...bloque, fecha: null } as never])).toThrow();
  });
  it('no ofrece un turno que termina después del bloque', () => {
    const slots = generarIntervalos([{ ...bloque, horaInicio: '23:45', horaFin: '00:15' }], '2026-11-02');
    expect(slots).toHaveLength(1);
    expect(slots[0].fin.toISOString()).toBe('2026-11-03T03:15:00.000Z');
  });
  it('no repite fechas y solo lee bloques semanales para recuperar duraciones', () => {
    const historico = { ...bloque, fecha: undefined };
    expect(generarIntervalos([bloque], '2026-11-09')).toEqual([]);
    expect(generarIntervalos([bloque], '2027-11-02')).toEqual([]);
    expect(generarIntervalos([historico], '2026-11-02')).toEqual([]);
    expect(generarIntervalos([historico], '2026-11-02', true)).toHaveLength(4);
    expect(() => validarBloques([{ ...bloque, fecha: '2026-02-30' }])).toThrow();
  });
  it('compara intervalos, no solamente horas de inicio', () => {
    expect(seSuperponen(0, 30, 15, 45)).toBe(true);
    expect(seSuperponen(0, 30, 30, 60)).toBe(false);
  });
});
