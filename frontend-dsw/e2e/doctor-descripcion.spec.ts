import { expect, test } from '@playwright/test';

test('un doctor guarda su descripción y la ficha del catálogo la muestra', async ({ page }) => {
  const perfil = { id: 1, nombre: 'Ana', apellido: 'Pérez', email: 'ana@example.com', rol: 'doctor' };
  let descripcion = 'Atiendo consultas de clínica médica.';
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: {
    user: { id: 'ana', role: 'doctor' },
    session: { id: 'sesion', userId: 'ana', expiresAt: '2035-01-01' },
  } }));
  await page.route('**/api/usuarios/me', route => route.fulfill({ json: { data: perfil } }));
  await page.route('**/api/usuarios/1', route => route.fulfill({ json: { data: perfil } }));
  await page.route('**/api/doctores/mios', route => route.fulfill({ json: { data: { descripcion } } }));
  await page.route('**/api/doctores/mios/descripcion', route => {
    expect(route.request().method()).toBe('PATCH');
    descripcion = route.request().postDataJSON().descripcion;
    return route.fulfill({ json: { data: { descripcion } } });
  });
  await page.goto('/perfil');
  const campo = page.getByRole('textbox', { name: 'Descripción' });
  await expect(campo).toHaveValue(descripcion);
  const nuevaDescripcion = 'Atiendo consultas de clínica médica y medicina preventiva.';
  await campo.fill(nuevaDescripcion);
  await page.getByRole('button', { name: 'Guardar descripción' }).click();
  await expect(page.getByText('Descripción guardada.')).toBeVisible();

  await page.route('**/api/especialidades?conMedicosActivos=true', route => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/doctores?conAgenda=true', route => route.fulfill({ json: {
    data: [{ matricula: 700001, nombre: perfil.nombre, apellido: perfil.apellido, descripcion }],
  } }));
  await page.getByRole('link', { name: 'Doctores', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Especialidad' })).toHaveText('Todas las especialidades');
  await expect(page.getByText(nuevaDescripcion)).toBeVisible();
});
