import { randomUUID } from 'node:crypto';
import { afterAll, expect, it, vi } from 'vitest';
import 'dotenv/config';

vi.stubEnv('NODE_ENV', 'test');
vi.stubEnv('RESEND_API_KEY', 're_prueba');
vi.stubEnv('RESEND_FROM', 'Hospital Ripper <turnos@example.com>');
const { auth, authPool } = await import('../../../dist/shared/auth/auth.js');
const { orm } = await import('../../../dist/shared/db/orm.js');
const { Usuario } = await import('../../../dist/recursos/usuarios/usuario.entidad.js');

const email = `recuperacion.${randomUUID()}@example.com`;
let userId: string | undefined;
const passwordInicial = 'contraseña-inicial';
const passwordNueva = 'contraseña-distinta'.repeat(16);

async function verificarEnlace(token: string) {
  const respuesta = await auth.handler(new Request(`${auth.options.baseURL}/api/auth/verificar-enlace-recuperacion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }));
  expect(respuesta.status).toBe(200);
  return respuesta.json();
}

afterAll(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  if (userId) {
    await authPool.execute('DELETE FROM auth_verification WHERE value = ?', [userId]);
    await authPool.execute('DELETE FROM auth_session WHERE userId = ?', [userId]);
    await authPool.execute('DELETE FROM auth_account WHERE userId = ?', [userId]);
    await orm.em.fork().nativeDelete(Usuario, { authUserId: userId });
    await authPool.execute('DELETE FROM auth_user WHERE id = ?', [userId]);
  }
  await authPool.end();
  await orm.close();
});

it('avisa el alta, acepta una contraseña larga y rechaza enlaces usados o vencidos', async () => {
  const correos: Array<{ to: string[]; subject: string; text: string }> = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, opciones: RequestInit) => {
    expect(url).toBe('https://api.resend.com/emails');
    expect(new Headers(opciones.headers).get('Authorization')).toBe('Bearer re_prueba');
    correos.push(JSON.parse(String(opciones.body)));
    return Response.json({ id: 'correo-prueba' });
  }));

  const alta = await auth.api.signUpEmail({
    body: { email, password: passwordInicial, name: 'Paciente', apellido: 'Prueba', dni: randomUUID() },
  });
  userId = alta.user.id;
  expect(correos[0]).toMatchObject({ to: [email], subject: 'Tu cuenta de Hospital Ripper fue creada' });
  expect(await auth.api.requestPasswordReset({ body: { email } })).toEqual(
    await auth.api.requestPasswordReset({ body: { email: `desconocido.${email}` } }),
  );
  expect(correos).toHaveLength(2);
  expect(correos[1].to).toEqual([email]);
  const enlace = new URL(correos[1].text.split('\n')[1]);
  const token = new URLSearchParams(enlace.hash.slice(1)).get('token')!;
  expect(enlace.pathname).toBe('/recuperar-password');
  expect(token).toBeTruthy();
  expect(await verificarEnlace(token)).toEqual({ valido: true });
  expect(await auth.api.resetPassword({ body: { token, newPassword: passwordNueva } })).toEqual({ status: true });
  expect(await verificarEnlace(token)).toEqual({ valido: false });
  await expect(auth.api.resetPassword({ body: { token, newPassword: passwordInicial } })).rejects.toThrow();
  const [sesiones] = await authPool.execute('SELECT id FROM auth_session WHERE userId = ?', [userId]);
  expect(sesiones).toEqual([]);

  await auth.api.requestPasswordReset({ body: { email } });
  const enlaceVencido = new URL(correos[2].text.split('\n')[1]);
  const tokenVencido = new URLSearchParams(enlaceVencido.hash.slice(1)).get('token')!;
  await authPool.execute('UPDATE auth_verification SET expiresAt = ? WHERE identifier = ?', [
    new Date(Date.now() - 60_000),
    `reset-password:${tokenVencido}`,
  ]);
  expect(await verificarEnlace(tokenVencido)).toEqual({ valido: false });
  await expect(auth.api.resetPassword({
    body: { token: tokenVencido, newPassword: passwordInicial },
  })).rejects.toMatchObject({ body: { code: 'INVALID_TOKEN' } });
  expect((await auth.api.signInEmail({ body: { email, password: passwordNueva } })).user.id).toBe(userId);
});
