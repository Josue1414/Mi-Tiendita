// src/vistas/login/componentes/SeleccionSucursal.tsx
import { ArrowLeft, Store } from "lucide-react";
import { supabase } from "../../../servicios/supabase";
import type { EstadoVistaLogin } from "../useVistaLogin";

type Props = Pick<
  EstadoVistaLogin,
  | "setSeleccionandoSucursal"
  | "errorSaaS"
  | "sucursalesDisponibles"
  | "procesarSeleccionSucursal"
  | "cargandoSaaS"
>;

export default function SeleccionSucursal({
  setSeleccionandoSucursal,
  errorSaaS,
  sucursalesDisponibles,
  procesarSeleccionSucursal,
  cargandoSaaS,
}: Props) {
  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
      <button
        onClick={() => {
          setSeleccionandoSucursal(false);
          supabase.auth.signOut();
        }}
        className="self-start p-2 -ml-2 mb-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <ArrowLeft size={20} />
      </button>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
        <Store className="text-emerald-600" /> Selecciona tu Sucursal
      </h2>

      {errorSaaS && (
        <p className="text-red-500 text-xs font-medium bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-900/30 mb-4">
          {errorSaaS}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {sucursalesDisponibles.map((sucursal) => (
          <button
            key={sucursal.id}
            onClick={() => procesarSeleccionSucursal(sucursal)}
            disabled={cargandoSaaS}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20 transition-all text-left group bg-white dark:bg-slate-900 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex flex-col">
              <span className="font-bold text-slate-900 dark:text-white text-base group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {sucursal.nombre}
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                PLAN {sucursal.plan_id || "ESTANDAR"}
              </span>
            </div>
            <ArrowLeft size={20} className="text-slate-300 group-hover:text-emerald-500 transition-colors rotate-180" />
          </button>
        ))}
      </div>
    </div>
  );
}
