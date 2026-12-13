import { createContext, useContext } from 'react';
import type { UsuarioSesion } from '../Tipos/dominio';

interface AuthContextValue {
  usuario: UsuarioSesion | null;
  estaAutenticado: boolean;
  cargandoSesion: boolean;
  guardarSesion: (usuario: UsuarioSesion) => void;
  actualizarUsuario: (parcial: Partial<UsuarioSesion>) => void;
  cerrarSesion: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return contexto;
}
