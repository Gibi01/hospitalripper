import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/get-session', (route) => route.fulfill({ json: null }));
});

test('el registro exitoso inicia sesión sin pedir otro login', async ({ page }) => {
  let autenticado = false;
  const perfil = { id: 1, nombre: 'Ana', apellido: 'Test', email: 'ana@test.com', rol: 'paciente' };
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: autenticado ? {
    user: { id: 'ana', name: 'Ana', email: perfil.email },
    session: { id: 'sesion', userId: 'ana', expiresAt: new Date(Date.now() + 86400000).toISOString() },
  } : null }));
  await page.route('**/api/usuarios/me', route => route.fulfill({ json: { data: perfil } }));
  await page.route('**/api/usuarios', (route) => {
    autenticado = true;
    return route.fulfill({ json: { data: perfil } });
  });
  await page.goto('/registro');
  const nombre = page.getByLabel('Nombre', { exact: true });
  const apellido = page.getByLabel('Apellido', { exact: true });
  const dni = page.getByLabel('DNI', { exact: true });
  await nombre.pressSequentially('a2na');
  await apellido.fill('Pé4rez Gómez!');
  await dni.fill('12.345.678x');
  await expect(nombre).toHaveValue('Ana');
  await expect(apellido).toHaveValue('Pérez Gómez');
  await expect(dni).toHaveValue('12345678');
  await page.getByLabel('Email', { exact: true }).fill('ana@test.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('12345678');
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill('12345678');
  await page.getByRole('button', { name: 'Registrarme', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('img', { name: 'Ana Test' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: 'Ana Test' })).toBeVisible();
});

test('el enlace anterior de reservas lleva al directorio de doctores', async ({ page }) => {
  await page.route('**/api/doctores?conAgenda=true', ruta => ruta.fulfill({ json: { data: [] } }));
  await page.route('**/api/especialidades?conMedicosActivos=true', ruta => ruta.fulfill({ json: { data: [] } }));
  await page.goto('/reserva');
  await expect(page).toHaveURL(/\/doctores$/);
  await expect(page.getByRole('heading', { name: 'Doctores', exact: true })).toBeVisible();
});
