// src/vistas/login/componentes/SeleccionUsuario.tsx
import { ArrowLeft, Briefcase, LogOut, Shield, ShieldCheck } from "lucide-react";
import { cn } from "../../../utilidades/utils";
import type { EstadoVistaLogin } from "../useVistaLogin";

type Props = Pick<
  EstadoVistaLogin,
  "usuariosActivos" | "manejarRegresoCuenta" | "setUsuarioSeleccionado"
>;

export default function SeleccionUsuario({
  usuariosActivos,
  manejarRegresoCuenta,
  setUsuarioSeleccionado,
}: Props) {
  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Selecciona tu usuario</h2>
        <button
          onClick={manejarRegresoCuenta}
          className="text-xs font-semibold text-slate-500 hover:text-red-500 flex items-center gap-1 transition-colors"
        >
          <LogOut size={14} /> Desvincular equipo
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {usuariosActivos.length === 0 ? (
          <p className="text-sm text-center text-slate-500 py-4">
            No hay trabajadores registrados. Por favor, conéctate a internet para sincronizar la información.
          </p>
        ) : (
          usuariosActivos.map((usuario) => (
            <button
              key={usuario.id}
              onClick={() => setUsuarioSeleccionado(usuario)}
              className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20 transition-all text-left group bg-white dark:bg-slate-900 shadow-sm"
            >
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-lg shadow-inner transition-transform group-hover:scale-105",
                usuario.rol === "DUENO" ? "bg-purple-500" : usuario.rol === "SUPERVISOR" ? "bg-indigo-500" : "bg-blue-500"
              )}>
                {usuario.nombre.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {usuario.nombre}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                  {usuario.rol === "DUENO"
                    ? <Shield size={12} className="text-purple-500" />
                    : usuario.rol === "SUPERVISOR"
                      ? <ShieldCheck size={12} className="text-indigo-500" />
                      : <Briefcase size={12} className="text-blue-500" />}
                  <span className={cn(
                    usuario.rol === "DUENO"
                      ? "text-purple-600 dark:text-purple-400"
                      : usuario.rol === "SUPERVISOR"
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-blue-600 dark:text-blue-400"
                  )}>
                    {usuario.rol === "DUENO" ? "Dueño" : usuario.rol === "SUPERVISOR" ? "Supervisor" : "Trabajador"}
                  </span>
                </div>
              </div>
              <div className="text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 transition-colors">
                <ArrowLeft size={20} className="rotate-180" />
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
