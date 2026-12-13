// src/componentes/ui/escaner/CapturaFotoProducto.tsx
import { useEffect, useMemo, useRef, type ChangeEvent } from "react";
import { Camera, ImagePlus } from "lucide-react";

interface PropsCapturaFotoProducto {
  foto: File | null;
  alSeleccionar: (foto: File | null) => void;
  vista: "inicio" | "resumen";
  alContinuar?: () => void;
}

export default function CapturaFotoProducto({
  foto,
  alSeleccionar,
  vista,
  alContinuar,
}: PropsCapturaFotoProducto) {
  const inputCamaraRef = useRef<HTMLInputElement>(null);
  const inputGaleriaRef = useRef<HTMLInputElement>(null);
  const vistaPreviaFoto = useMemo(() => foto ? URL.createObjectURL(foto) : null, [foto]);

  useEffect(() => () => {
    if (vistaPreviaFoto) URL.revokeObjectURL(vistaPreviaFoto);
  }, [vistaPreviaFoto]);

  const seleccionarFoto = (evento: ChangeEvent<HTMLInputElement>) => {
    alSeleccionar(evento.target.files?.[0] ?? null);
    evento.target.value = "";
  };

  if (vista === "resumen" && !foto) return null;

  return (
    <div className={vista === "inicio" ? "space-y-4" : ""}>
      <input
        ref={inputCamaraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={seleccionarFoto}
      />
      <input
        ref={inputGaleriaRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={seleccionarFoto}
      />

      {vista === "resumen" ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 dark:border-white/10">
          {vistaPreviaFoto && <img src={vistaPreviaFoto} alt="Foto del producto" className="h-16 w-16 rounded-lg object-cover" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{foto?.name}</p>
            <div className="mt-1 flex gap-3">
              <button type="button" onClick={() => inputCamaraRef.current?.click()} className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Tomar otra
              </button>
              <button type="button" onClick={() => inputGaleriaRef.current?.click()} className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Elegir otra
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {vistaPreviaFoto ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
              <img src={vistaPreviaFoto} alt="Foto del producto" className="max-h-64 w-full object-contain" />
            </div>
          ) : (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <Camera size={28} className="text-emerald-600" />
              La fotografía es opcional, pero ayuda a identificar el producto.
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => inputCamaraRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Camera size={17} /> {foto ? "Tomar otra foto" : "Tomar foto"}
            </button>
            <button
              type="button"
              onClick={() => inputGaleriaRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ImagePlus size={17} /> Elegir foto
            </button>
          </div>
          <button
            type="button"
            onClick={alContinuar}
            className="w-full rounded-xl border border-emerald-200 px-3 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/50 dark:text-emerald-300 dark:hover:bg-emerald-900/20"
          >
            Continuar con los datos del producto
          </button>
        </>
      )}
    </div>
  );
}
