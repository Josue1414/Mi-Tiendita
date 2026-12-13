// src/componentes/ui/ModalEscanerCodigo.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Barcode, Camera, PackagePlus, X } from "lucide-react";
import { useEscanerCodigoBarras } from "../../hooks/useEscanerCodigoBarras";
import PanelCamaraEscaner from "../pos/PanelCamaraEscaner";
import NuevoProductoRapido from "./escaner/NuevoProductoRapido";

interface PropsModalEscanerCodigo {
  abierto: boolean;
  alCerrar: () => void;
  alDetectar: (codigo: string) => void;
  permitirNuevoProducto?: boolean;
}

type DetectorCodigo = { detect: (imagen: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };
type ConstructorDetector = new (opciones?: { formats?: string[] }) => DetectorCodigo;

export default function ModalEscanerCodigo({
  abierto,
  alCerrar,
  alDetectar,
  permitirNuevoProducto = false,
}: PropsModalEscanerCodigo) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const codigoManualRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [escaneando, setEscaneando] = useState(false);
  const [codigoManual, setCodigoManual] = useState("");
  const [usarCamara, setUsarCamara] = useState(true);
  const [vistaModal, setVistaModal] = useState<"escaner" | "nuevo-producto">("escaner");
  const [modoTeclado, setModoTeclado] = useState<"numeric" | "text">("numeric");
  const esAndroidNativo = Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  const cerrarModal = useCallback(() => {
    setModoTeclado("numeric");
    setVistaModal("escaner");
    alCerrar();
  }, [alCerrar]);
  const cambiarVista = (vista: "escaner" | "nuevo-producto") => {
    setVistaModal(vista);
    setError("");
  };

  // Permite que el modal intercepte el escáner físico directamente y se cierre solo
  useEscanerCodigoBarras((codigo) => {
    alDetectar(codigo);
    cerrarModal();
  }, abierto && vistaModal === "escaner");

  const enviarCodigoManual = () => {
    const codigo = codigoManual.trim();
    if (codigo.length < 4) {
      setError("Escribe un código válido de al menos 4 caracteres.");
      return;
    }
    alDetectar(codigo);
    cerrarModal();
  };

  useEffect(() => {
    if (!abierto || vistaModal !== "escaner" || esAndroidNativo || !usarCamara) return;
    let cancelado = false;
    const iniciar = async () => {
      try {
        const stream = await navigator.mediaDevices?.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (cancelado || !stream || !videoRef.current) {
          stream?.getTracks().forEach((pista) => pista.stop());
          return;
        }
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const Constructor = (window as Window & { BarcodeDetector?: ConstructorDetector }).BarcodeDetector;
        if (!Constructor) {
          setError("Tu navegador no detecta códigos desde la cámara. Usa un escáner USB o captura el código manualmente.");
          return;
        }
        const detector = new Constructor({ formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "itf", "codabar"] });
        setEscaneando(true);
        const revisar = async () => {
          if (cancelado || !videoRef.current) return;
          try {
            const resultados = await detector.detect(videoRef.current);
            const codigo = resultados[0]?.rawValue?.trim();
            if (codigo) {
              alDetectar(codigo);
              cerrarModal();
              return;
            }
          } catch {
            setError("No se pudo leer el código. Acerca y enfoca la etiqueta.");
          }
          window.setTimeout(revisar, 250);
        };
        revisar();
      } catch {
        setError("No se pudo abrir la cámara. Concede permiso al navegador o escribe el código manualmente.");
      }
    };
    iniciar();
    return () => {
      cancelado = true;
      streamRef.current?.getTracks().forEach((pista) => pista.stop());
      streamRef.current = null;
      setEscaneando(false);
    };
  }, [abierto, vistaModal, cerrarModal, alDetectar, esAndroidNativo, usarCamara]);

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={cerrarModal}>
      <div className={`${vistaModal === "nuevo-producto" ? "flex max-h-[90vh] flex-col" : ""} w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900`} onClick={(evento) => evento.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-white/10">
          {permitirNuevoProducto ? (
            <>
              <div role="tablist" aria-label="Modo de escaneo" className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  role="tab"
                  aria-selected={vistaModal === "escaner"}
                  onClick={() => cambiarVista("escaner")}
                  className={`rounded-md px-2 py-1.5 text-xs font-bold ${vistaModal === "escaner" ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}
                >
                  <Barcode size={14} className="mr-1 inline" /> Código
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={vistaModal === "nuevo-producto"}
                  onClick={() => cambiarVista("nuevo-producto")}
                  className={`rounded-md px-2 py-1.5 text-xs font-bold ${vistaModal === "nuevo-producto" ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}
                >
                  <PackagePlus size={14} className="mr-1 inline" /> Nuevo
                </button>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                  <Camera size={18} className="shrink-0 text-emerald-600" />
                  {vistaModal === "escaner" ? "Escanear código" : "Nuevo producto"}
                </h2>
                <button onClick={cerrarModal} aria-label="Cerrar cámara" className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
              </div>
            </>
          ) : (
            <>
              <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                <Camera size={18} className="shrink-0 text-emerald-600" />
                Escanear código
              </h2>
              <button onClick={cerrarModal} aria-label="Cerrar cámara" className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
            </>
          )}
        </div>
        {vistaModal === "nuevo-producto" ? (
          <div className="min-h-0 overflow-y-auto">
            <NuevoProductoRapido alCerrar={cerrarModal} />
          </div>
        ) : (
          <>
            {esAndroidNativo ? (
              <div className="p-4 pb-0">
                <button
                  type="button"
                  onClick={() => setUsarCamara((activa) => !activa)}
                  aria-pressed={usarCamara}
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${usarCamara ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-900/20 dark:text-emerald-300" : "border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300"}`}
                >
                  {usarCamara ? "Cámara activa · Toca para desactivarla" : "Cámara desactivada · Toca para activarla"}
                </button>
                {usarCamara && (
                  <div className="mt-3">
                    <PanelCamaraEscaner
                      activo={abierto && vistaModal === "escaner"}
                      alDetectar={(codigo) => {
                        alDetectar(codigo);
                        cerrarModal();
                      }}
                      className="w-full"
                    />
                  </div>
                )}
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {usarCamara ? "La cámara se inicia automáticamente. Si no se activa, usa el botón de reintento del visor." : "Conecta el lector OTG; puedes escanear directamente en el campo de código."}
                </p>
              </div>
            ) : (
              <div className="relative aspect-video bg-slate-950">
                <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
                <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-emerald-400/90" />
                {!escaneando && <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-white/80"><Barcode size={26} className="mr-2" /> Preparando cámara...</div>}
              </div>
            )}
            <div className="p-4">
              {!esAndroidNativo && <p className="text-xs text-slate-500 dark:text-slate-400">Apunta al código de la envoltura y mantenlo dentro del recuadro.</p>}
              {error && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">{error}</p>}
              {(!esAndroidNativo || usarCamara) && (
                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 dark:border-white/10 dark:text-slate-200">
                  <Camera size={16} /> Usar foto del código
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={() => setError("La lectura desde foto depende del soporte del navegador. Si no se detecta, escribe el código manualmente.")} />
                </label>
              )}
              <div className="mt-3 border-t border-slate-200 pt-3 dark:border-white/10">
                <label htmlFor="codigo-manual" className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">Escribir código manualmente</label>
                <div className="flex gap-2">
                  <input
                    id="codigo-manual"
                    ref={codigoManualRef}
                    type="text"
                    inputMode={modoTeclado}
                    autoComplete="off"
                    autoFocus={esAndroidNativo && !usarCamara}
                    value={codigoManual}
                    onChange={(evento) => setCodigoManual(evento.target.value)}
                    onKeyDown={(evento) => { if (evento.key === "Enter") enviarCodigoManual(); }}
                    placeholder="Ej. ABC1234567890"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-mono outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onPointerDown={(evento) => evento.preventDefault()}
                    onClick={() => {
                      setModoTeclado((modoActual) => modoActual === "numeric" ? "text" : "numeric");
                      codigoManualRef.current?.focus();
                    }}
                    aria-label={modoTeclado === "numeric" ? "Cambiar al teclado de letras" : "Cambiar al teclado numérico"}
                    title={modoTeclado === "numeric" ? "Cambiar al teclado de letras" : "Cambiar al teclado numérico"}
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {modoTeclado === "numeric" ? "ABC" : "123"}
                  </button>
                  <button type="button" onClick={enviarCodigoManual} className="rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">Buscar</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}