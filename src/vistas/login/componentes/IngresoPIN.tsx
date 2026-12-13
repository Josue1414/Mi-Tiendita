// src/vistas/login/componentes/IngresoPIN.tsx
import { ArrowLeft, Eye, EyeOff, Lock } from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "../../../utilidades/utils";
import type { EstadoVistaLogin } from "../useVistaLogin";

type EstiloTextoProtegido = CSSProperties & { WebkitTextSecurity: "none" | "disc" };

type Props = Pick<
  EstadoVistaLogin,
  | "usuarioSeleccionado"
  | "manejarRegresoPIN"
  | "mostrarPin"
  | "setMostrarPin"
  | "pinIngresado"
  | "setPinIngresado"
  | "errorMensaje"
  | "setErrorMensaje"
  | "manejarEnvioPin"
>;

export default function IngresoPIN({
  usuarioSeleccionado,
  manejarRegresoPIN,
  mostrarPin,
  setMostrarPin,
  pinIngresado,
  setPinIngresado,
  errorMensaje,
  setErrorMensaje,
  manejarEnvioPin,
}: Props) {
  if (!usuarioSeleccionado) return null;

  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
      <button
        onClick={manejarRegresoPIN}
        className="self-start p-2 -ml-2 mb-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <ArrowLeft size={20} />
      </button>
      <div className="flex flex-col items-center text-center mb-8">
        <div className={cn(
          "w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-white text-2xl shadow-lg mb-4 ring-4 ring-white dark:ring-slate-900",
          usuarioSeleccionado.rol === "DUENO" ? "bg-purple-500" : usuarioSeleccionado.rol === "SUPERVISOR" ? "bg-indigo-500" : "bg-blue-500"
        )}>
          {usuarioSeleccionado.nombre.substring(0, 2).toUpperCase()}
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{usuarioSeleccionado.nombre}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Ingresa tu PIN de seguridad</p>
      </div>

      <div onKeyDown={(e) => { if (e.key === "Enter") manejarEnvioPin(); }} className="flex flex-col gap-4">
        <div className="relative flex items-center justify-center">
          <Lock className="absolute left-5 text-slate-400" size={20} />
          <input
            type="text"
            style={{ WebkitTextSecurity: mostrarPin ? "none" : "disc" } as EstiloTextoProtegido}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            data-lpignore="true"
            value={pinIngresado}
            onChange={(e) => {
              setPinIngresado(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
              setErrorMensaje("");
            }}
            className={cn(
              "w-full text-center tracking-[0.5em] text-2xl font-mono bg-slate-50 dark:bg-slate-950 border-2 rounded-2xl py-4 pr-12 outline-none focus:ring-4 transition-all text-slate-900 dark:text-slate-100 placeholder:tracking-normal",
              errorMensaje
                ? "border-red-500 focus:ring-red-500/20 text-red-600 animate-in shake bg-red-50/50 dark:bg-red-900/10"
                : "border-slate-200 dark:border-white/10 focus:border-emerald-500 focus:ring-emerald-500/20"
            )}
            placeholder="••••"
            maxLength={6}
          />
          <button
            type="button"
            onClick={() => setMostrarPin(!mostrarPin)}
            className="absolute right-5 text-slate-400 hover:text-emerald-600 transition-colors"
          >
            {mostrarPin ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {errorMensaje && <p className="text-red-500 text-sm text-center font-medium animate-in fade-in">{errorMensaje}</p>}
        <button
          type="button"
          onClick={manejarEnvioPin}
          className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg py-4 rounded-2xl shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02]"
        >
          Ingresar al Sistema
        </button>
      </div>
    </div>
  );
}
