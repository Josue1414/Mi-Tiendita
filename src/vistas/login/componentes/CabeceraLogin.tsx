// src/vistas/login/componentes/CabeceraLogin.tsx
import { Crown, Laptop } from "lucide-react";
import { cn } from "../../../utilidades/utils";
import logoTienda from "../../../../assets/icon.png";
import type { EstadoVistaLogin } from "../useVistaLogin";

type Props = Pick<
  EstadoVistaLogin,
  | "cuentaSaaSLogueada"
  | "nombreTienda"
  | "planActivo"
  | "modoActualizarPassword"
  | "seleccionandoSucursal"
  | "nombrePC"
>;

export default function CabeceraLogin({
  cuentaSaaSLogueada,
  nombreTienda,
  planActivo,
  modoActualizarPassword,
  seleccionandoSucursal,
  nombrePC,
}: Props) {
  return (
    <>
      {nombrePC && window.apiLocal && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-white/60 dark:bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-200/50 dark:border-white/10 backdrop-blur-md z-20 shadow-sm transition-all hover:bg-white dark:hover:bg-slate-900">
          <Laptop size={12} className="text-emerald-600 dark:text-emerald-500" />
          {nombrePC}
        </div>
      )}

      <div className="mb-8 flex flex-col items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500 z-10">
        <div className="h-20 w-20 overflow-hidden rounded-2xl shadow-xl shadow-emerald-600/20 ring-1 ring-black/5">
          <img src={logoTienda} alt="Logo de Mi Tienda" className="h-full w-full object-cover" />
        </div>

        <div className="flex flex-col items-center gap-2">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight text-center flex items-center justify-center gap-3">
            {cuentaSaaSLogueada ? nombreTienda : "Bienvenido a Mi Tienda"}
          </h1>
          {cuentaSaaSLogueada && planActivo && (
            <span className={cn(
              "flex items-center gap-1.5 text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-full border",
              planActivo === "PLUS"
                ? "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/50"
                : planActivo === "ESTANDAR"
                  ? "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/50"
                  : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
            )}>
              <Crown size={12} /> PLAN {planActivo}
            </span>
          )}
        </div>

        <p className="text-sm text-slate-500 dark:text-slate-400 text-center font-medium px-4">
          {modoActualizarPassword
            ? "Crea una nueva contraseña"
            : cuentaSaaSLogueada
              ? "Selecciona tu usuario de caja"
              : seleccionandoSucursal
                ? "Elige a qué negocio deseas acceder"
                : "Inicia sesión en tu cuenta para acceder a tu sucursal."}
        </p>
      </div>
    </>
  );
}
