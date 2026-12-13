// src/vistas/login/componentes/FormularioPassword.tsx
import { CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import type { EstadoVistaLogin } from "../useVistaLogin";

type Props = Pick<
  EstadoVistaLogin,
  | "nuevaPassword"
  | "setNuevaPassword"
  | "confirmarPassword"
  | "setConfirmarPassword"
  | "mostrarNuevaPassword"
  | "setMostrarNuevaPassword"
  | "mostrarConfirmarPassword"
  | "setMostrarConfirmarPassword"
  | "cargandoSaaS"
  | "errorSaaS"
  | "mensajeExito"
  | "cumpleLongitudPassword"
  | "cumpleMayusculaPassword"
  | "cumpleCaracterEspecialPassword"
  | "contrasenasCoinciden"
  | "criterioPasswordClass"
  | "manejarActualizarPassword"
  | "setErrorSaaS"
>;

export default function FormularioPassword({
  nuevaPassword,
  setNuevaPassword,
  confirmarPassword,
  setConfirmarPassword,
  mostrarNuevaPassword,
  setMostrarNuevaPassword,
  mostrarConfirmarPassword,
  setMostrarConfirmarPassword,
  cargandoSaaS,
  errorSaaS,
  mensajeExito,
  cumpleLongitudPassword,
  cumpleMayusculaPassword,
  cumpleCaracterEspecialPassword,
  contrasenasCoinciden,
  criterioPasswordClass,
  manejarActualizarPassword,
  setErrorSaaS,
}: Props) {
  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
        <KeyRound className="text-emerald-600" /> Crear Nueva Contraseña
      </h2>
      <p className="text-xs text-slate-500 mb-6">
        Ingresa tu nueva contraseña para volver a acceder a la cuenta.
      </p>

      <form onSubmit={manejarActualizarPassword} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
            Nueva Contraseña
          </label>
          <div className="relative">
            <input
              type={mostrarNuevaPassword ? "text" : "password"}
              required
              autoFocus
              value={nuevaPassword}
              onChange={(e) => {
                setNuevaPassword(e.target.value);
                setErrorSaaS("");
              }}
              disabled={cargandoSaaS}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-3 pr-12 outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-white transition-all disabled:opacity-50"
              placeholder="Mínimo 8 caracteres"
            />
            <button
              type="button"
              onClick={() => setMostrarNuevaPassword(!mostrarNuevaPassword)}
              aria-label={mostrarNuevaPassword ? "Ocultar nueva contraseña" : "Mostrar nueva contraseña"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors disabled:opacity-50"
              disabled={cargandoSaaS}
            >
              {mostrarNuevaPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <ul className="space-y-1 text-xs" aria-live="polite">
          <li className={`flex items-center gap-2 ${criterioPasswordClass(cumpleLongitudPassword)}`}>
            <CheckCircle2 size={14} /> Al menos 8 caracteres
          </li>
          <li className={`flex items-center gap-2 ${criterioPasswordClass(cumpleMayusculaPassword)}`}>
            <CheckCircle2 size={14} /> Al menos una letra mayúscula
          </li>
          <li className={`flex items-center gap-2 ${criterioPasswordClass(cumpleCaracterEspecialPassword)}`}>
            <CheckCircle2 size={14} /> Al menos un carácter especial (por ejemplo, # o !)
          </li>
        </ul>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
            Confirmar Contraseña
          </label>
          <div className="relative">
            <input
              type={mostrarConfirmarPassword ? "text" : "password"}
              required
              value={confirmarPassword}
              onChange={(e) => {
                setConfirmarPassword(e.target.value);
                setErrorSaaS("");
              }}
              disabled={cargandoSaaS}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-3 pr-12 outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-white transition-all disabled:opacity-50"
              placeholder="Escribe de nuevo tu contraseña"
            />
            <button
              type="button"
              onClick={() => setMostrarConfirmarPassword(!mostrarConfirmarPassword)}
              aria-label={mostrarConfirmarPassword ? "Ocultar confirmación de contraseña" : "Mostrar confirmación de contraseña"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors disabled:opacity-50"
              disabled={cargandoSaaS}
            >
              {mostrarConfirmarPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {confirmarPassword.length > 0 && (
            <p className={`mt-2 flex items-center gap-2 text-xs ${criterioPasswordClass(contrasenasCoinciden)}`} aria-live="polite">
              <CheckCircle2 size={14} />
              {contrasenasCoinciden ? "Las contraseñas coinciden" : "Las contraseñas no coinciden"}
            </p>
          )}
        </div>

        {errorSaaS && (
          <p className="text-red-500 text-xs font-medium bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-900/30">
            {errorSaaS}
          </p>
        )}
        {mensajeExito && (
          <p className="text-emerald-600 text-xs font-medium bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
            {mensajeExito}
          </p>
        )}

        <button
          type="submit"
          disabled={cargandoSaaS || !cumpleLongitudPassword || !cumpleMayusculaPassword || !cumpleCaracterEspecialPassword || !contrasenasCoinciden}
          className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base py-3.5 rounded-2xl shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
        >
          {cargandoSaaS
            ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>Guardando...</>
            : "Guardar Contraseña"}
        </button>
      </form>
    </div>
  );
}
