import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { borrarReservaPendiente } from '../Servicios/turnos/reservaPendiente';
import type { UsuarioSesion } from '../Tipos/dominio';
import { authClient } from '../Servicios/autenticacion/authClient';
import { AuthContext } from './useAuth';
import { obtenerSesion } from '../Servicios/autenticacion/authService';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const { data: sesion, isPending, refetch } = authClient.useSession();
  const idSesion = sesion?.user.id;
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Retira los datos de la autenticación anterior; no se guardan nuevas credenciales aquí.
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }, []);

  useEffect(() => {
    if (isPending) return;
    let cancelado = false;
    async function cargarPerfil() {
      if (cancelado) return;
      if (!idSesion) {
        setUsuario(null);
        setCargandoPerfil(false);
        return;
      }
      setCargandoPerfil(true);
      try {
        const perfil = await obtenerSesion();
        if (!cancelado) setUsuario(perfil);
      } catch {
        if (!cancelado) setUsuario(null);
      } finally {
        if (!cancelado) setCargandoPerfil(false);
      }
    }
    void Promise.resolve().then(cargarPerfil);
    return () => { cancelado = true; };
  }, [idSesion, isPending]);

  useEffect(() => {
    function manejarSesionVencida() {
      setUsuario(null);
      navigate('/login', { replace: true, state: { from: location.pathname, mensaje: 'Tu sesión expiró. Iniciá sesión de nuevo.' } });
    }
    window.addEventListener('auth:sesion-vencida', manejarSesionVencida);
    return () => window.removeEventListener('auth:sesion-vencida', manejarSesionVencida);
  }, [navigate, location.pathname]);

  const cerrarSesion = async () => {
    const { error } = await authClient.signOut();
    if (error) throw new Error(error.message ?? 'No se pudo cerrar la sesión');
    borrarReservaPendiente();
    setUsuario(null);
  };

  return <AuthContext.Provider value={{
    usuario, estaAutenticado: usuario !== null,
    cargandoSesion: isPending || cargandoPerfil,
    guardarSesion: (perfil) => { setUsuario(perfil); void refetch(); },
    actualizarUsuario: (parcial) => setUsuario((prev) => prev ? { ...prev, ...parcial } : null),
    cerrarSesion,
  }}>{children}</AuthContext.Provider>;
}
