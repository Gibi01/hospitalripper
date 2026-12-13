import { test, expect, type Page } from '@playwright/test';
test.beforeEach(async ({ page }) => { page.on('pageerror', error => console.error('BROWSER:', error.message)); page.on('console', msg => { if (msg.type() === 'error') console.error('CONSOLE:', msg.text()); }); });
async function preparar(page: Page, rol: 'doctor' | 'admin') {
  await page.route('**/api/auth/get-session', r => r.fulfill({ json: { user: { id: 'test', role: rol }, session: { id: 'sesion', userId: 'test', expiresAt: '2035-01-01' } } }));
  await page.route('**/api/usuarios/me', r => r.fulfill({ json: { data: { id: 1, nombre: 'Ana', apellido: 'Test', rol } } }));
  const doc = { matricula: 700011, nombre: 'Laura', apellido: 'Méndez', activo: true };
  await page.route('**/api/doctores/mios', r => r.fulfill({ json: { data: doc } }));
  await page.route('**/api/doctores', r => r.fulfill({ json: { data: [doc] } }));
}
for (const rol of ['doctor', 'admin'] as const) {
  for (const width of [390, 1440]) {
    test(`editor ${rol} a ${width}px: bloque nocturno y confirmación`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 1000 }); await preparar(page, rol);
      await page.clock.setFixedTime(new Date('2030-11-04T08:00:00-03:00'));
      let guardado = false;
      const semana = { version: 0, activo: true, bloques: [] as unknown[], sinDuracion: [] };
      await page.route('**/api/agendas/mensual/700011', r => {
        if (r.request().method() === 'PUT') {
          const data = r.request().postDataJSON();
          expect(data.bloques[0].fecha).toBe('2030-11-04');
          expect(data.bloques[0].terminaDiaSiguiente).toBe(true);
          expect(data.bloques[0].duracionTurnoMinutos).toBe(20);
          expect(data.aceptarExcepciones).toBe(true);
          guardado = true; semana.bloques = data.bloques; semana.version++;
        }
        return r.fulfill({ json: { data: semana } });
      });
      await page.route('**/api/agendas/mensual/700011/previsualizar', r => r.fulfill({ json: { data: { token: 'revision', version: 0, excepciones: [{ id: 1, fechaHoraTurno: '2030-11-04T12:00:00Z', duracionTurnoMinutos: 30 }] } } }));
      await page.goto(rol === 'doctor' ? '/mi-agenda' : '/admin/agendas');
      if (rol === 'admin') { await page.getByRole('combobox').fill('Laura'); await page.getByRole('option', { name: /Laura/ }).click(); }
      await page.getByRole('button', { name: 'Agregar bloque', exact: true }).click();
      const dialogo = page.getByRole('dialog');
      const duracion = page.getByLabel('Duración del turno (minutos)', { exact: true });
      const vistaPrevia = dialogo.getByRole('region', { name: 'Vista previa de turnos' });
      await expect(dialogo.getByLabel('Fecha')).toHaveValue('2030-11-04');
      await expect(duracion).toHaveValue('30');
      await page.getByLabel('Inicio', { exact: true }).fill('15:30');
      await page.getByLabel('Fin', { exact: true }).fill('16:00');
      await duracion.fill('45');
      await expect(vistaPrevia).toContainText('No entra ningún turno completo.');
      await expect(vistaPrevia).toContainText('16:15');
      await duracion.fill('20');
      await expect(vistaPrevia).toContainText('Entra 1 turno completo de 20 min y termina a las 15:50.');
      await expect(vistaPrevia).toContainText('Otro turno terminaría a las 16:10, 10 min después del fin del bloque.');
      await dialogo.getByRole('button', { name: 'Aplicar al borrador' }).click();
      await expect(dialogo.getByRole('alert')).toContainText('La duración de 20 min no encaja en un bloque de 30 min.');
      await dialogo.screenshot({ path: info.outputPath('vista-previa-bloque.png'), animations: 'disabled' });

      await expect(dialogo.getByRole('checkbox')).toHaveCount(0);
      await page.getByLabel('Inicio', { exact: true }).fill('22:00');
      await page.getByLabel('Fin', { exact: true }).fill('22:00');
      await expect(vistaPrevia).toContainText('Entran 72 turnos completos de 20 min.');
      await page.getByLabel('Fin', { exact: true }).fill('02:00');
      await expect(vistaPrevia).toContainText('Entran 12 turnos completos de 20 min. El último termina a las 02:00 (+1 día).');
      await expect(vistaPrevia).not.toContainText('Sobran');
      await expect(dialogo.getByText('Finaliza el martes, 5 de noviembre')).toBeVisible();
      await duracion.clear();
      await expect(duracion).toHaveValue('');
      await page.getByRole('button', { name: 'Aplicar al borrador' }).click();
      await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Ingresá una duración');
      await duracion.pressSequentially('20');
      await page.getByRole('button', { name: 'Aplicar al borrador' }).click();
      await expect(page.getByText('Cambios sin guardar.', { exact: false })).toBeVisible();
      await page.getByRole('button', { name: 'Revisar y guardar agenda' }).click();
      await expect(page.getByRole('button', { name: 'Confirmar agenda' })).toBeDisabled();
      await page.getByRole('checkbox', { name: /Confirmo que se atenderán/ }).check();
      await page.getByRole('button', { name: 'Confirmar agenda' }).click();
      await expect(page.getByText('Agenda guardada.', { exact: false })).toBeVisible(); expect(guardado).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath('agenda.png'), fullPage: true, animations: 'disabled' });
    });
  }
}

test('cada mes muestra solo sus bloques y permite elegir una fecha en el calendario', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2030-11-04T08:00:00-03:00'));
  await preparar(page, 'doctor');
  const bloques = ['2030-11-04', '2030-12-04'].map(fecha => ({
    fecha, horaInicio: '09:00', horaFin: '11:00', duracionTurnoMinutos: 30, terminaDiaSiguiente: false,
  }));
  await page.route('**/api/agendas/mensual/700011', r =>
    r.fulfill({ json: { data: { version: 0, activo: true, bloques, sinDuracion: [] } } }));
  await page.goto('/mi-agenda');
  await expect(page.getByRole('button', { name: /Editar bloque del lunes, 4 de noviembre/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Editar bloque del miércoles, 4 de diciembre/ })).toHaveCount(0);
  await page.locator('.fc-next-button').click();
  await expect(page.getByRole('button', { name: /Editar bloque del miércoles, 4 de diciembre/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Editar bloque del lunes, 4 de noviembre/ })).toHaveCount(0);
  await page.locator('.fc-daygrid-day[data-date="2030-12-10"] .fc-daygrid-day-frame').click();
  await expect(page.getByRole('dialog').getByLabel('Fecha')).toHaveValue('2030-12-10');
});
