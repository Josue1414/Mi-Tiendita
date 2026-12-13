// src/vistas/login/VistaLogin.tsx
import ModalAviso from "../../componentes/ui/ModalAviso";
import { useVistaLogin } from "./useVistaLogin";
import AccesoCuenta from "./componentes/AccesoCuenta";
import CabeceraLogin from "./componentes/CabeceraLogin";
import FormularioPassword from "./componentes/FormularioPassword";
import IngresoPIN from "./componentes/IngresoPIN";
import SeleccionUsuario from "./componentes/SeleccionUsuario";

const URL_LOGIN_CATALOGO =
  import.meta.env.VITE_URL_LOGIN_CATALOGO || "https://ahorratiempo.com.mx/#/iniciar-sesion";

export default function VistaLogin() {
  const estado = useVistaLogin();

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-emerald-50/30 dark:bg-slate-950 p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[40vh] bg-gradient-to-b from-emerald-600/10 to-transparent -z-10 pointer-events-none"></div>

      <ModalAviso
        abierto={Boolean(estado.avisoSuscripcion)}
        titulo={estado.avisoSuscripcion?.titulo ?? ""}
        mensaje={estado.avisoSuscripcion?.mensaje ?? ""}
        tipo={estado.avisoSuscripcion?.tipo ?? "advertencia"}
        enlaceUrl={estado.avisoSuscripcion?.tipo === "bloqueo" ? URL_LOGIN_CATALOGO : undefined}
        enlaceTexto="Renovar en mi cuenta"
        alCerrar={() => estado.setAvisoSuscripcion(null)}
      />
      <ModalAviso
        abierto={Boolean(estado.avisoRecordatorio)}
        titulo={estado.avisoRecordatorio?.titulo ?? ""}
        mensaje={estado.avisoRecordatorio?.mensaje ?? ""}
        tipo="recordatorio"
        enlaceUrl={URL_LOGIN_CATALOGO}
        enlaceTexto="Ir a mi cuenta"
        alCerrar={estado.confirmarRecordatorio}
      />

      <CabeceraLogin {...estado} />

      <div className="efecto-cristal w-full max-w-md bg-white/90 dark:bg-slate-900/90 rounded-[2rem] p-6 md:p-8 shadow-2xl border border-slate-200/50 dark:border-white/10 relative overflow-hidden z-10">
        {estado.modoActualizarPassword ? (
          <FormularioPassword {...estado} />
        ) : !estado.cuentaSaaSLogueada ? (
          <AccesoCuenta {...estado} />
        ) : !estado.usuarioSeleccionado ? (
          <SeleccionUsuario {...estado} />
        ) : (
          <IngresoPIN {...estado} />
        )}
      </div>

      <p className="mt-8 text-xs text-slate-400 dark:text-slate-500 font-medium z-10 text-center">
        &copy; {new Date().getFullYear()} Mi Tienda Software. <br className="sm:hidden" />
        <a
          href="https://ahorratiempo.com.mx"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300"
        >
          Conoce más en AhorraTiempo.com.mx
        </a>
      </p>
      <p className="mt-1 text-[10px] text-slate-400/80 dark:text-slate-500/80 z-10 text-center">Versión 1.7.3</p>
    </div>
  );
}
