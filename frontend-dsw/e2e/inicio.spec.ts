import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: null }));
  const cardiologia = { idEspecialidad: 1, descripcionEsp: 'Cardiología', icono: 'corazon' };
  await page.route('**/api/especialidades?conMedicosActivos=true', route => route.fulfill({ json: {
    data: [cardiologia, { idEspecialidad: 2, descripcionEsp: 'Clínica médica' }],
  } }));
  await page.route('**/api/doctores?conAgenda=true', route => route.fulfill({ json: {
    data: [{ matricula: 1, nombre: 'Sam', apellido: 'Rodrigues', especialidades: [cardiologia] }],
  } }));
});

test('el pie identifica la demo y lleva a Contacto con el título enfocado en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-AR');
  const pie = page.getByRole('contentinfo');
  await expect(pie.getByText('Sitio de demostración. Usá solo datos ficticios.')).toBeVisible();
  await expect(pie.getByRole('link', { name: 'Doctores' })).toHaveAttribute('href', '/doctores');
  await expect(pie.getByRole('link', { name: 'Especialidades', exact: true })).toHaveCount(0);

  await pie.getByRole('link', { name: 'Sobre nosotros' }).focus();
  await page.keyboard.press('Tab');
  await expect(pie.getByRole('link', { name: 'Contacto', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/contacto$/);
  const titulo = page.getByRole('heading', { name: 'Contacto', exact: true });
  await expect(titulo).toBeFocused();
  await expect(titulo).toBeInViewport();
  await expect(page.getByRole('textbox')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'política de privacidad' })).toHaveAttribute('href', '/privacidad');
});

test('Registro enlaza a Privacidad y una ruta desconocida muestra la pantalla 404', async ({ page }) => {
  await page.goto('/registro');
  await expect(page.getByText(/Los turnos son simulados/)).toBeVisible();
  await page.getByRole('link', { name: 'política de privacidad' }).click();
  await expect(page.getByRole('heading', { name: 'Privacidad', exact: true })).toBeVisible();
  await page.goto('/ruta-que-no-existe');
  await expect(page.getByRole('heading', { name: /404.*Página no encontrada/ })).toBeVisible();
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { name: 'Tu próxima consulta, más simple.' })).toBeVisible();
});

test('Trabaja con nosotros abre la página y carga la imagen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Trabaja con nosotros' }).click();
  await expect(page).toHaveURL(/\/trabaja-con-nosotros$/);
  await expect(page.getByRole('heading', { name: 'Trabaja con nosotros' })).toBeFocused();
  const imagen = page.getByRole('img', { name: /Un gato blanco/ });
  await expect(imagen).toBeVisible();
  await expect.poll(() => imagen.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1254);
});

for (const width of [320, 390, 1440]) {
  test(`inicio completo, enlaces y contacto a ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tu próxima consulta, más simple.');
    const pasos = page.getByRole('region', { name: 'Reservá en 3 pasos' });
    await expect(pasos).toHaveCSS('background-color', 'rgb(216, 214, 219)');
    await expect(pasos.getByRole('list')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.getByRole('heading', { level: 1 }).getByText('simple.', { exact: true })).toHaveCSS('text-decoration-color', 'rgb(215, 41, 50)');
    await expect(page.getByRole('link', { name: 'Reservar un turno', exact: true })).toHaveAttribute('href', '/doctores');
    await expect(page.getByRole('link', { name: 'Ver mis turnos', exact: true })).toHaveAttribute('href', '/mis-turnos?pendientes=1');
    const imagen = page.getByRole('img', { name: 'Raiden vestido de médico atiende a un paciente en el consultorio' });
    await expect(imagen).toBeVisible();
    await expect.poll(() => imagen.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText(/Los turnos son simulados/)).toBeVisible();
    await expect(page.getByRole('heading', { name: '¿Necesitás ayuda?' })).toHaveCount(0);
    const pie = page.getByRole('contentinfo');
    await expect(pie.getByText('Santa Fe 581, Rosario')).toBeVisible();
    const mapa = pie.getByRole('link', { name: /Monumento Nacional a la Bandera en Google Maps/ });
    const destino = new URL((await mapa.getAttribute('href'))!);
    expect(destino.hostname).toBe('www.google.com');
    expect(destino.searchParams.get('query')).toContain('Monumento Nacional a la Bandera, Santa Fe 581, Rosario');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath(`inicio-${width}.png`), fullPage: true });
  });
}

test('Sobre nosotros reemplaza Especialidades en la navegación', async ({ page }) => {
  await page.goto('/');
  const cabecera = page.getByRole('banner');
  await expect(cabecera.getByRole('link', { name: 'Especialidades', exact: true })).toHaveCount(0);
  await cabecera.getByRole('link', { name: 'Sobre nosotros', exact: true }).click();
  await expect(page).toHaveURL(/\/sobre-nosotros$/);
  await expect(page.getByRole('heading', { name: 'Sobre nosotros', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Nuestra historia' })).toBeVisible();
  await page.goto('/especialidades/1/turnos');
  await expect(page.getByRole('heading', { name: /404.*Página no encontrada/ })).toBeVisible();
});

test('Inicio enlaza solo las especialidades con agenda y responde las preguntas frecuentes', async ({ page }) => {
  await page.goto('/');
  const especialidades = page.getByRole('region', { name: 'Buscá por especialidad' });
  await expect(especialidades.getByRole('link', { name: 'Clínica médica' })).toHaveCount(0);
  const cardiologia = especialidades.getByRole('link', { name: 'Cardiología' });
  await expect(cardiologia).toHaveAttribute('href', '/doctores?especialidadId=1');
  await expect(cardiologia.locator('svg')).toHaveCSS('color', 'rgb(215, 41, 50)');
  await page.getByRole('button', { name: '¿Qué significa primera consulta?' }).click();
  await expect(page.getByText(/nunca te atendiste con ese profesional/)).toBeVisible();
  await cardiologia.click();
  await expect(page).toHaveURL(/\/doctores\?especialidadId=1$/);
  await expect(page.getByText('Mostrando doctores de Cardiología')).toBeVisible();
});

for (const width of [320, 1440]) {
  test(`Sobre nosotros muestra la historia ilustrada a ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/sobre-nosotros');
    const titulo = page.getByRole('heading', { name: 'Sobre nosotros', exact: true });
    await expect(titulo).toBeVisible();
    expect(await titulo.evaluate(el => getComputedStyle(el, '::after').backgroundColor)).toBe('rgb(215, 41, 50)');
    for (const foto of await page.getByRole('main').getByRole('img').all()) {
      await foto.scrollIntoViewIfNeeded();
      await expect.poll(() => foto.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    }
    const historia = page.getByRole('region', { name: 'Nuestra historia' });
    await expect(historia.getByRole('listitem')).toHaveCount(3);
    const filosofia = page.getByRole('region', { name: 'Nuestra filosofía' });
    await expect(filosofia.getByRole('heading', { level: 3 })).toHaveText(['Escuchar', 'Explicar con claridad', 'Acompañar']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: info.outputPath('sobre-nosotros.png'), fullPage: true });
  });
}
