import { test, expect, type Page } from '@playwright/test';
test.beforeEach(async ({ page }) => { page.on('pageerror', error => console.error('BROWSER:', error.message)); page.on('console', msg => { if (msg.type() === 'error') console.error('CONSOLE:', msg.text()); }); });

async function sesion(page: Page, rol = 'paciente') {
  await page.route('**/api/auth/get-session', r => r.fulfill({ json: { user: { id: 'test', role: rol }, session: { id: 'sesion', userId: 'test', expiresAt: '2035-01-01' } } }));
  await page.route('**/api/usuarios/me', r => r.fulfill({ json: { data: { id: 1, nombre: 'Ana', apellido: 'Test', rol } } }));
  await page.route('**/api/motivos-cancelacion', r => r.fulfill({ json: { data: [{ id: 1, descripcion: 'Cambio de horario' }] } }));
}
for (const movil of [false, true]) {
  test('calendario de paciente: consulta y cancelación ' + (movil ? 'móvil' : 'escritorio'), async ({ page }, info) => {
    await page.setViewportSize({ width: movil ? 390 : 1440, height: 1000 });
    await sesion(page);
    await page.clock.setFixedTime(new Date('2026-11-04T08:00:00-03:00'));
    const inicio = new Date('2026-11-04T23:00:00-03:00');
    const turno = { id: 2, doctor: { nombre: 'Laura', apellido: 'Méndez', especialidades: [{ idEspecialidad: 1, descripcionEsp: 'Cardiología' }] }, especialidad: 'Cardiología', estado: 'pendiente', fechaHoraTurno: inicio.toISOString(), duracionTurnoMinutos: 30, obraSocial: null };
    await page.route('**/api/turnos/mios?**', r => r.fulfill({ json: { data: [turno] } }));
    await page.route('**/api/turnos/2', r => r.fulfill({ json: { data: turno } }));
    let cancelado = false;
    await page.route('**/api/turnos/2/cancelar', r => {
      expect(r.request().postDataJSON()).toEqual(movil
        ? { motivoCancelacion: 'Surgió un imprevisto' }
        : { motivoCancelacionPreestablecidoId: 1 });
      cancelado = true;
      turno.estado = 'cancelado';
      return r.fulfill({ json: { data: turno } });
    });
    await page.goto('/mis-turnos');
    const evento = movil ? page.getByRole('button', { name: /Laura Méndez.*Ver detalle/ }).first() : page.locator('.fc-event').filter({ hasText: 'Laura Méndez' }).first();
    await expect(evento).toBeAttached();
    await expect(page.locator('.fc-event-draggable')).toHaveCount(0);
    await evento.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('calendario.png'), fullPage: true, animations: 'disabled' });
    if (!movil) {
      await expect(page.locator('.fc-col-header-cell-cushion').filter({ hasText: /^miércoles$/ })).toBeVisible();
      for (const vista of ['Semana', 'Día']) {
        await page.getByRole('button', { name: vista, exact: true }).click();
        await expect(page.locator('.fc-col-header-cell-cushion').filter({ hasText: /miércoles/ })).toBeVisible();
        const titulo = page.locator('.fc-timegrid-event .fc-event-title').filter({ hasText: 'Laura Méndez' });
        await expect(titulo).toHaveCount(1);
        expect(await titulo.evaluate(elemento => {
          const texto = document.createRange();
          texto.selectNodeContents(elemento);
          const tarjeta = elemento.closest('.fc-timegrid-event')!.getBoundingClientRect();
          return texto.getBoundingClientRect().bottom <= tarjeta.bottom;
        })).toBe(true);
      }
      await page.getByRole('button', { name: 'Mes', exact: true }).click();
    }
    await evento.click();
    await expect(page.getByRole('dialog')).toContainText('Cardiología');
    const detalle = page.getByRole('dialog');
    const hora = detalle.getByText('23:00', { exact: true });
    const duracion = detalle.getByText('Duración: 30 minutos', { exact: true });
    await expect(hora).toBeVisible();
    await expect(duracion).toBeVisible();
    const posicionHora = (await hora.boundingBox())!;
    const posicionDuracion = (await duracion.boundingBox())!;
    expect(posicionDuracion.x - posicionHora.x - posicionHora.width).toBeGreaterThanOrEqual(16);
    await page.screenshot({ path: info.outputPath('mis-turnos.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('button', { name: 'Cancelar turno', exact: true }).click();
    const selector = page.getByRole('combobox', { name: 'Motivo de cancelación' });
    await selector.click();
    const campoLibre = page.getByRole('textbox', { name: 'Motivo de cancelación personalizado' });
    await page.getByRole('option', { name: 'Otro motivo', exact: true }).click();
    await campoLibre.fill('Surgió un imprevisto');
    if (!movil) {
      await selector.click();
      await page.getByRole('option', { name: 'Cambio de horario', exact: true }).click();
      await expect(campoLibre).toHaveCount(0);
    }
    await page.getByRole('button', { name: 'Confirmar cancelación' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(cancelado).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const ancho of [1440, 390]) {
  test(`doctor consulta la primera visita y cancela un turno iniciado a ${ancho}px`, async ({ page }, info) => {
    await page.setViewportSize({ width: ancho, height: ancho === 390 ? 844 : 900 });
    await sesion(page, 'doctor');
    await page.clock.setFixedTime(new Date('2030-11-04T08:00:00-03:00'));
    const turno = { id: 3, doctor: { nombre: 'Laura', apellido: 'Méndez' }, paciente: { nombre: 'Ana', apellido: 'Pérez', dni: '12345678' }, estado: 'pendiente', primeraConsulta: true, fechaHoraTurno: '2030-11-04T10:55:00.000Z', duracionTurnoMinutos: 30, obraSocial: null };
    await page.route('**/api/turnos/atiendo?**', r => r.fulfill({ json: { data: [turno] } }));
    await page.route('**/api/turnos/3', r => r.fulfill({ json: { data: turno } }));
    let cancelado = false;
    await page.route('**/api/turnos/3/cancelar', r => {
      expect(r.request().postDataJSON()).toEqual({ motivoCancelacionPreestablecidoId: 1 });
      turno.estado = 'cancelado';
      cancelado = true;
      return r.fulfill({ json: { data: turno } });
    });
    await page.goto('/mis-turnos/atender');
    const evento = ancho === 390
      ? page.getByRole('button', { name: /Ana Pérez.*Ver detalle/ }).first()
      : page.locator('.fc-event').filter({ hasText: 'Ana Pérez' }).first();
    await evento.click();
    const detalle = page.getByRole('dialog');
    await expect(detalle.getByText('Pendiente', { exact: true })).toBeVisible();
    expect(await detalle.evaluate(elemento => elemento.scrollWidth === elemento.clientWidth)).toBe(true);
    await detalle.screenshot({ path: info.outputPath('detalle-turno.png'), animations: 'disabled' });
    await expect(page.getByRole('dialog')).toContainText('12345678');
    await expect(page.getByRole('button', { name: 'Marcar asistencia' })).toBeEnabled();
    await expect(page.locator('.fc-event-draggable')).toHaveCount(0);
    await expect(page.getByRole('dialog').getByRole('definition').filter({ hasText: /^Sí$/ })).toBeVisible();
    const cancelar = page.getByRole('button', { name: 'Cancelar turno', exact: true });
    await expect(cancelar).toBeEnabled();
    await page.getByRole('button', { name: 'Cancelar turno', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('El paciente recibirá un aviso por correo.');
    await page.getByRole('combobox', { name: 'Motivo de cancelación' }).click();
    await page.getByRole('option', { name: 'Cambio de horario', exact: true }).click();
    await page.getByRole('button', { name: 'Confirmar cancelación' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(cancelado).toBe(true);
    const eventoCancelado = ancho === 390
      ? page.getByRole('button', { name: /Ana Pérez.*Ver detalle/ }).first()
      : page.locator('.fc-event').filter({ hasText: 'Ana Pérez · Cancelado' }).first();
    await eventoCancelado.click();
    await expect(detalle.getByText('Cancelado', { exact: true })).toBeVisible();
    await expect(cancelar).toHaveCount(0);

    turno.estado = 'no_asistido';
    await page.reload();
    await evento.click();
    await expect(detalle.getByText('No asistido', { exact: true })).toBeVisible();
    await expect(cancelar).toHaveCount(0);
    await expect(detalle.getByRole('button', { name: 'Cerrar' })).toBeVisible();
    await detalle.screenshot({ path: info.outputPath('detalle-no-asistido.png'), animations: 'disabled' });
  });
}
