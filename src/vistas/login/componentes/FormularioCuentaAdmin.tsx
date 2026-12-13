// src/vistas/login/componentes/FormularioCuentaAdmin.tsx
import { Eye, EyeOff, UserCircle, WifiOff } from "lucide-react";
import type { CSSProperties } from "react";
import type { EstadoVistaLogin } from "../useVistaLogin";

type EstiloTextoProtegido = CSSProperties & { WebkitTextSecurity: "none" | "disc" };

type Props = Pick<
  EstadoVistaLogin,
  | "modoOfflineInfo"
  | "emailSaaS"
  | "setEmailSaaS"
  | "passwordSaaS"
  | "setPasswordSaaS"
  | "errorSaaS"
  | "cargandoSaaS"
  | "manejarLoginSaaS"
  | "mostrarPassword"
  | "setMostrarPassword"
  | "setModoRecuperacion"
  | "setErrorSaaS"
>;

export default function FormularioCuentaAdmin({
  modoOfflineInfo,
  emailSaaS,
  setEmailSaaS,
  passwordSaaS,
  setPasswordSaaS,
  errorSaaS,
  cargandoSaaS,
  manejarLoginSaaS,
  mostrarPassword,
  setMostrarPassword,
  setModoRecuperacion,
  setErrorSaaS,
}: Props) {
  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-left-4 duration-300">
      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center justify-between">
        <span className="flex items-center gap-2"><UserCircle className="text-emerald-600" /> Cuenta Admin</span>
        {modoOfflineInfo && (
          <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
            <WifiOff size={12} /> Offline
          </span>
        )}
      </h2>

      <div onKeyDown={(e) => { if (e.key === "Enter") manejarLoginSaaS(); }} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
            Correo Electrónico
          </label>
          <input
            type="text"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            data-lpignore="true"
            value={emailSaaS}
            onChange={(e) => setEmailSaaS(e.target.value)}
            disabled={modoOfflineInfo}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-white transition-all disabled:opacity-50"
            placeholder="admin@mitienda.com"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
            Contraseña
          </label>
          <div className="relative">
            <input
              type="text"
              style={{ WebkitTextSecurity: mostrarPassword ? "none" : "disc" } as EstiloTextoProtegido}
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
              data-lpignore="true"
              value={passwordSaaS}
              onChange={(e) => setPasswordSaaS(e.target.value)}
              disabled={modoOfflineInfo}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-3 pr-12 outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-white transition-all disabled:opacity-50"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setMostrarPassword(!mostrarPassword)}
              disabled={modoOfflineInfo}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition-colors disabled:opacity-50"
            >
              {mostrarPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {errorSaaS && (
          <p className="text-red-500 text-xs font-medium bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-900/30">
            {errorSaaS}
          </p>
        )}

        <button
          type="button"
          onClick={manejarLoginSaaS}
          disabled={cargandoSaaS || modoOfflineInfo}
          className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base py-3.5 rounded-2xl shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 flex justify-center items-center gap-2"
        >
          {cargandoSaaS
            ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>Conectando...</>
            : "Iniciar Sesión"}
        </button>

        <div className="text-center mt-4">
          <button
            type="button"
            onClick={() => {
              setModoRecuperacion(true);
              setErrorSaaS("");
            }}
            disabled={modoOfflineInfo}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors disabled:opacity-50"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
      </div>
    </div>
  );
}
