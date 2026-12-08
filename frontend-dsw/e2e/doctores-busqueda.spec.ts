import { expect, test } from '@playwright/test';

test('buscar por nombre agrupa las pulsaciones en una sola petición', async ({ page }) => {
  await page.route('**/api/auth/get-session', ruta => ruta.fulfill({ json: null }));
  await page.route('**/api/especialidades?conMedicosActivos=true', ruta => ruta.fulfill({ json: { data: [] } }));
  let peticiones = 0;
  await page.route('**/api/doctores?conAgenda=true', ruta => {
    peticiones++;
    return ruta.fulfill({ json: { data: [
      { matricula: 1, nombre: 'Ana', apellido: 'Pérez' },
      { matricula: 2, nombre: 'Luis', apellido: 'Silva' },
    ] } });
  });
  await page.goto('/doctores');
  await expect(page.getByText('Dr./Dra. Luis Silva')).toBeVisible();
  const peticionesIniciales = peticiones;
  await page.clock.install();
  const busqueda = page.getByRole('textbox', { name: 'Buscar por nombre o apellido' });
  await busqueda.pressSequentially('Ana', { delay: 60 });
  expect(peticiones).toBe(peticionesIniciales);
  await expect(page.getByText('Dr./Dra. Luis Silva')).toBeVisible();
  await page.clock.runFor(400);
  await expect(page.getByText('Dr./Dra. Luis Silva')).toHaveCount(0);
  await expect(page.getByText('Dr./Dra. Ana Pérez')).toBeVisible();
  expect(peticiones).toBe(peticionesIniciales + 1);
  await expect(page).toHaveURL(/nombre=Ana/);
});
