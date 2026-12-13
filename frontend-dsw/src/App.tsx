import AdminUsuarioDetalle from './Paginas/administracion/usuarios/AdminUsuarioDetalle';
import AdminAgendas from './Paginas/administracion/AdminAgendas';
import { Routes, Route, Navigate } from "react-router-dom";

import Inicio from "./Paginas/publicas/Inicio";
import Contacto from "./Paginas/publicas/Contacto";
import Privacidad from './Paginas/publicas/Privacidad';
import PaginaNoEncontrada from './Paginas/publicas/PaginaNoEncontrada';
import TrabajaConNosotros from './Paginas/publicas/TrabajaConNosotros';
import Doctores from "./Paginas/doctores/Doctores";
import DoctorDetalle from "./Paginas/doctores/DoctorDetalle";
import SobreNosotros from "./Paginas/publicas/SobreNosotros";
import Registro from "./Paginas/autenticacion/Registro";
import Login from "./Paginas/autenticacion/Login";
import RecuperarPassword from "./Paginas/autenticacion/RecuperarPassword";
import MisTurnos from "./Paginas/turnos/MisTurnos";
import TurnosPacientes from "./Paginas/turnos/TurnosPacientes";
import MiAgenda from "./Paginas/doctores/MiAgenda";
import Perfil from "./Paginas/cuenta/Perfil";
import AdminCargaDatos from "./Paginas/administracion/AdminCargaDatos";
import AdminModificarDatos from "./Paginas/administracion/AdminModificarDatos";
import AdminUsuarios from './Paginas/administracion/usuarios/AdminUsuarios';
import RutaPrivada from "./Componentes/navegacion/RutaPrivada";
import MarcoAdmin from './Componentes/navegacion/MarcoAdmin';
import RutaAdmin from "./Componentes/navegacion/RutaAdmin";
import RutaDoctor from "./Componentes/navegacion/RutaDoctor";

function App() {
  return (
    <Routes>
      <Route element={<RutaAdmin><MarcoAdmin /></RutaAdmin>}>
        <Route path="/admin/agendas" element={<AdminAgendas />} />
        <Route path="/admin/usuarios/:id" element={<AdminUsuarioDetalle />} />
        <Route path="/admin/usuarios" element={<AdminUsuarios />} />
        <Route path="/admin/carga" element={<AdminCargaDatos />} />
        <Route path="/admin/modificar" element={<AdminModificarDatos />} />
      </Route>
      <Route path="/" element={<Inicio />} />
      <Route path="/contacto" element={<Contacto />} />
      <Route path="/privacidad" element={<Privacidad />} />
      <Route path="/trabaja-con-nosotros" element={<TrabajaConNosotros />} />
      <Route path="/reserva" element={<Navigate to="/doctores" replace />} />
      <Route path="/sobre-nosotros" element={<SobreNosotros />} />
      <Route path="/doctores" element={<Doctores />} />
      <Route path="/doctores/:matricula" element={<DoctorDetalle />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/login" element={<Login />} />
      <Route path="/recuperar-password" element={<RecuperarPassword />} />
      <Route
        path="/mis-turnos"
        element={
          <RutaPrivada>
            <MisTurnos />
          </RutaPrivada>
        }
      />
      <Route
        path="/mis-turnos/atender"
        element={
          <RutaDoctor>
            <TurnosPacientes />
          </RutaDoctor>
        }
      />
      <Route
        path="/mi-agenda"
        element={
          <RutaDoctor>
            <MiAgenda />
          </RutaDoctor>
        }
      />
      <Route
        path="/perfil"
        element={
          <RutaPrivada>
            <Perfil />
          </RutaPrivada>
        }
      />
      <Route path="*" element={<PaginaNoEncontrada />} />
    </Routes>
  );
}

export default App;
