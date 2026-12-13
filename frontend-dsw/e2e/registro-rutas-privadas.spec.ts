import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/get-session', (route) => route.fulfill({ json: null }));
});

for (const ruta of ['/mis-turnos', '/perfil', '/mi-agenda', '/mis-turnos/atender', '/admin/carga', '/admin/modificar']) {
  test(`sin sesión, ${ruta} redirige al registro`, async ({ page }) => {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/registro$/);
    await expect(page.getByRole('button', { name: 'Registrarme' })).toBeVisible();
    if (ruta === '/mis-turnos') {
      const aviso = page.getByRole('alert').filter({ hasText: 'Creá una cuenta para ver tus turnos.' });
      await expect(aviso).toHaveCSS('font-size', '16px');
    }
  });
}

test(`reservar por doctor sin sesión redirige al registro sin crear un turno`, async ({ page }) => {
  const doctor = { matricula: 1, nombre: 'Ana', apellido: 'Test', foto: '/avatares-doctores/mistral.png', especialidades: [{ idEspecialidad: 1, descripcionEsp: "Clínica médica" }] };
  await page.clock.setFixedTime(new Date('2030-11-04T08:00:00-03:00'));
  const horario = new Date('2030-11-04T10:00:00-03:00');
  let reservas = 0;
  await page.route('**/api/doctores/1', (route) => route.fulfill({ json: { data: doctor } }));
  await page.route('**/api/obras-sociales', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/turnos/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const data = path.includes('disponibilidad-mes') ? []
      : [horario.toISOString()];
    return route.fulfill({ json: { data } });
  });
  await page.route('**/api/turnos', (route) => {
    reservas += 1;
    return route.fulfill({ status: 401, json: { message: 'Sin sesión' } });
  });
  await page.goto('/doctores/1');
  await page.getByRole('button', { name: '10:00', exact: true }).click();
    await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page).toHaveURL(/\/registro$/);
  await expect(page.getByText('Creá una cuenta para reservar un turno.')).toBeVisible();
  expect(reservas).toBe(0);
});
