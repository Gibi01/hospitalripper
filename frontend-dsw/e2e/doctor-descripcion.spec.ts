import { expect, test } from '@playwright/test';

test('el médico guarda todos los cambios de perfil con un solo botón', async ({ page }) => {
  const perfil = { id: 1, nombre: 'Ana', apellido: 'Pérez', email: 'ana@example.com', rol: 'doctor' };
  let descripcion = 'Atiendo consultas de clínica médica.';
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: {
    user: { id: 'ana', role: 'doctor' },
    session: { id: 'sesion', userId: 'ana', expiresAt: '2035-01-01' },
  } }));
  await page.route('**/api/usuarios/me', route => route.fulfill({ json: { data: perfil } }));
  let guardados = 0;
  await page.route('**/api/usuarios/1', route => {
    if (route.request().method() === 'PATCH') {
      guardados++;
      const datos = route.request().postDataJSON();
      expect(datos).toMatchObject({ direccion: 'La Rioja 123', profesional: { especialidadIds: [1] } });
      descripcion = datos.profesional.descripcion;
      return route.fulfill({ json: { data: { ...perfil, direccion: datos.direccion } } });
    }
    return route.fulfill({ json: { data: perfil } });
  });
  await page.route('**/api/doctores/mios', route => route.fulfill({ json: { data: { descripcion, tieneAgenda: false, especialidades: [] } } }));
  await page.route('**/api/especialidades', route => route.fulfill({ json: { data: [{ idEspecialidad: 1, descripcionEsp: 'Cardiología' }] } }));
  await page.goto('/perfil');
  const aviso = page.getByRole('alert').filter({ hasText: 'Todavía no tenés una agenda' });
  await expect(aviso.getByRole('link', { name: 'Ir a Mi agenda' })).toHaveAttribute('href', '/mi-agenda');
  const panel = await page.getByRole('heading', { name: 'Ana Pérez' }).boundingBox();
  const alerta = await aviso.boundingBox();
  expect(alerta!.x).toBeGreaterThan(panel!.x + panel!.width);
  const campo = page.getByRole('textbox', { name: 'Descripción' });
  await expect(campo).toHaveValue(descripcion);
  const nuevaDescripcion = 'Atiendo consultas de clínica médica y medicina preventiva.';
  await campo.fill(nuevaDescripcion);
  await expect(page.getByText(new RegExp(`^${nuevaDescripcion.length}/500 caracteres`))).toBeVisible();
  await page.getByRole('textbox', { name: 'Domicilio' }).fill('La Rioja 123');
  await page.getByRole('button', { name: /Especialidades Ninguna seleccionada/ }).click();
  const cardiologia = page.getByRole('button', { name: 'Cardiología', exact: true });
  await cardiologia.click();
  await expect(cardiologia).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /^Guardar/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Perfil actualizado.')).toBeVisible();
  expect(guardados).toBe(1);

  await page.route('**/api/especialidades?conMedicosActivos=true', route => route.fulfill({ json: { data: [] } }));
  await page.route('**/api/doctores?conAgenda=true', route => route.fulfill({ json: {
    data: [{ matricula: 700001, nombre: perfil.nombre, apellido: perfil.apellido, descripcion }],
  } }));
  await page.getByRole('banner').getByRole('link', { name: 'Doctores', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Especialidad' })).toHaveText('Todas las especialidades');
  await expect(page.getByText(nuevaDescripcion)).toBeVisible();
});
