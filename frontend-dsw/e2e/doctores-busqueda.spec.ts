import { expect, test } from '@playwright/test';

test('buscar por nombre agrupa las pulsaciones en una sola petición', async ({ page }) => {
  await page.route('**/api/auth/get-session', ruta => ruta.fulfill({ json: null }));
  await page.route('**/api/especialidades?conMedicosActivos=true', ruta => ruta.fulfill({ json: { data: [] } }));
  let peticiones = 0;
  const descripcion = 'a'.repeat(125) + ' detalle completo';
  await page.route('**/api/doctores?conAgenda=true', ruta => {
    peticiones++;
    return ruta.fulfill({ json: { data: [
      { matricula: 1, nombre: 'Ana', apellido: 'Pérez', tratamiento: 'Dra', descripcion },
      { matricula: 2, nombre: 'Luis', apellido: 'Silva' },
    ] } });
  });
  await page.goto('/doctores');
  await expect(page.getByText('Luis Silva', { exact: true })).toBeVisible();
  await expect(page.getByText('Dra. Ana Pérez')).toBeVisible();
  await expect(page.getByText('a'.repeat(125) + '…', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ver más...' }).click();
  await expect(page.getByText(descripcion, { exact: true })).toBeVisible();
  const texto = await page.getByText(descripcion, { exact: true }).boundingBox();
  const reservar = await page.getByRole('button', { name: 'Reservar turno' }).first().boundingBox();
  expect(texto!.x + texto!.width).toBeLessThanOrEqual(reservar!.x);
  await expect(page).toHaveURL(/\/doctores$/);
  await page.getByRole('button', { name: 'Ver menos' }).click();
  const peticionesIniciales = peticiones;
  await page.clock.install();
  const busqueda = page.getByRole('textbox', { name: 'Buscar por nombre o apellido' });
  await busqueda.pressSequentially('Ana', { delay: 60 });
  expect(peticiones).toBe(peticionesIniciales);
  await expect(page.getByText('Luis Silva', { exact: true })).toBeVisible();
  await page.clock.runFor(400);
  await expect(page.getByText('Luis Silva', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Dra. Ana Pérez')).toBeVisible();
  expect(peticiones).toBe(peticionesIniciales + 1);
  await expect(page).toHaveURL(/nombre=Ana/);
});

test('filtra por especialidad y la preselecciona al abrir la ficha', async ({ page }) => {
  const cardiologia = { idEspecialidad: 1, descripcionEsp: 'Cardiología' };
  const clinica = { idEspecialidad: 2, descripcionEsp: 'Clínica médica' };
  const ana = { matricula: 1, nombre: 'Ana', apellido: 'Pérez', especialidades: [cardiologia, clinica] };
  await page.route('**/api/auth/get-session', ruta => ruta.fulfill({ json: null }));
  await page.route('**/api/especialidades?conMedicosActivos=true', ruta => ruta.fulfill({ json: { data: [cardiologia, clinica] } }));
  await page.route('**/api/doctores?conAgenda=true', ruta => ruta.fulfill({ json: { data: [
    ana, { matricula: 2, nombre: 'Luis', apellido: 'Silva', especialidades: [clinica] },
  ] } }));
  await page.route('**/api/doctores/1', ruta => ruta.fulfill({ json: { data: ana } }));
  await page.route('**/api/turnos/**', ruta => ruta.fulfill({ json: { data: [] } }));
  await page.route('**/api/obras-sociales', ruta => ruta.fulfill({ json: { data: [] } }));
  await page.goto('/doctores');
  await expect(page.getByText('Luis Silva', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Especialidad' }).click();
  await page.getByRole('option', { name: 'Cardiología' }).click();
  await expect(page.getByText('Luis Silva', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Reservar turno' }).click();
  await expect(page).toHaveURL(/\/doctores\/1\?especialidadId=1$/);
});
