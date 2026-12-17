// src/vistas/secciones_configuracion/SeccionAdministracion.tsx
import { useRef, useState, useEffect } from "react";
import { Store, ImageIcon, Trash2, AlertTriangle, Save, CheckCircle2, HardDrive, Info, FolderOpen, FileSpreadsheet, Download } from "lucide-react";
import { useEstadoConfiguracion } from "../../estado/estadoConfiguracion";
import { useEstadoInventario } from "../../estado/estadoInventario";
import { useEstadoTrabajadores } from "../../estado/estadoTrabajadores";
import { leerProductosExcel } from "../../servicios/importadorProductos";
import { exportarInventarioExcel } from "../../servicios/exportadorInventario";
import { cn } from "../../utilidades/utils";
import { guardarImagenLocal } from "../../servicios/baseDatosLocal";
import AyudaContextual from "../../componentes/ui/AyudaContextual";
import type { PropsSeccionConfig } from "../VistaConfiguracion";

const optimizarImagenLogo = async (dataUrl: string): Promise<string> => {
  if (!dataUrl.startsWith("data:image/")) return dataUrl;

  const imagen = new Image();
  await new Promise<void>((resolve, reject) => {
    imagen.onload = () => resolve();
    imagen.onerror = () => reject(new Error("No se pudo leer la imagen del logo."));
    imagen.src = dataUrl;
  });

  const maxAncho = 640;
  const maxAlto = 320;
  const escala = Math.min(1, maxAncho / imagen.naturalWidth, maxAlto / imagen.naturalHeight);
  if (escala === 1 && dataUrl.length <= 250_000) return dataUrl;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
  canvas.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("No se pudo preparar la imagen del logo para guardarla.");

  contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.85);
};

export default function SeccionAdministracion({ setAviso }: PropsSeccionConfig) {
  const {
    nombreTienda, mensajeTicket, directorioImagenes, teclaCobro, direccionTienda, logoTienda,
    teclaEfectivo, teclaTarjeta, teclaTransferencia, teclaCodi, teclaMercadoPago, teclaFiado, bancoTransferencia, titularTransferencia, cuentaTransferencia, mensajePago,
    habilitarFiados, setHabilitarFiados, modoAccesoFiados, setModoAccesoFiados,
    actualizarDatosTienda, setDirectorioImagenes, setTeclaCobro, actualizarDatosPago
  } = useEstadoConfiguracion();

  const { productos, categorias, agregarProducto } = useEstadoInventario();
  const { trabajadorActivo } = useEstadoTrabajadores();
  
  const esDueño = trabajadorActivo?.rol === "DUENO";
  const esSupervisor = trabajadorActivo?.rol === "SUPERVISOR";
  const puedeEditarTicket = esDueño || (esSupervisor && trabajadorActivo?.permisos?.cambiarInfoTicket);

  const [inputNombre, setInputNombre] = useState(nombreTienda || "");
  const [inputMensaje, setInputMensaje] = useState(mensajeTicket || "");
  const [inputDireccion, setInputDireccion] = useState(direccionTienda || "");
  const [inputLogo, setInputLogo] = useState(logoTienda || "");
  const [guardadoTienda, setGuardadoTienda] = useState(false);
  const [guardandoTienda, setGuardandoTienda] = useState(false);
  const [formPago, setFormPago] = useState({ teclaEfectivo, teclaTarjeta, teclaTransferencia, teclaCodi, teclaMercadoPago, teclaFiado, bancoTransferencia, titularTransferencia, cuentaTransferencia, mensajePago });
  const [cambiosPago, setCambiosPago] = useState(false);
  const [guardadoPago, setGuardadoPago] = useState(false);
  const [teclaTemporal, setTeclaTemporal] = useState(teclaCobro);
  const [importando, setImportando] = useState(false);

  const inputCarpetaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!cambiosPago) {
      setFormPago({ teclaEfectivo, teclaTarjeta, teclaTransferencia, teclaCodi, teclaMercadoPago, teclaFiado, bancoTransferencia, titularTransferencia, cuentaTransferencia, mensajePago });
      setTeclaTemporal(teclaCobro);
    }
  }, [teclaCobro, teclaEfectivo, teclaTarjeta, teclaTransferencia, teclaCodi, teclaMercadoPago, teclaFiado, bancoTransferencia, titularTransferencia, cuentaTransferencia, mensajePago, cambiosPago]);

  const manejarGuardarTienda = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!puedeEditarTicket && !esDueño) || guardandoTienda) return;

    setGuardandoTienda(true);
    try {
      const logoOptimizado = await optimizarImagenLogo(inputLogo);
      const resultado = await actualizarDatosTienda(inputNombre, inputMensaje, inputDireccion, logoOptimizado);
      if (logoOptimizado !== inputLogo) setInputLogo(logoOptimizado);
      setGuardadoTienda(true);
      setTimeout(() => setGuardadoTienda(false), 2000);

      if (resultado.errorNube) {
        setAviso({
          titulo: "Guardado en este dispositivo",
          mensaje: `Los datos se guardaron localmente, pero no se sincronizaron con la nube. Se volverá a intentar al abrir la aplicación con conexión. ${resultado.errorNube}`
        });
      }
    } catch (error) {
      console.error("No se pudo guardar la configuración de la tienda:", error);
      setAviso({
        titulo: "Error al guardar",
        mensaje: `No se pudieron guardar los datos de la tienda en este dispositivo. Inténtalo de nuevo. ${error instanceof Error ? error.message : String(error)}`
      });
    } finally {
      setGuardandoTienda(false);
    }
  };

  const manejarGuardarPagos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esDueño) return;
    await setTeclaCobro(teclaTemporal);
    await actualizarDatosPago(formPago);
    setCambiosPago(false);
    setGuardadoPago(true);
    setTimeout(() => setGuardadoPago(false), 2000);
  };

  const actualizarDatoPago = (campo: keyof typeof formPago, valor: string) => {
    if (!esDueño) return;
    setFormPago(prev => ({ ...prev, [campo]: valor }));
    setCambiosPago(true);
  };

  const capturarTeclaPago = (campo: "teclaEfectivo" | "teclaTarjeta" | "teclaTransferencia" | "teclaCodi" | "teclaMercadoPago" | "teclaFiado", evento: React.KeyboardEvent<HTMLInputElement>) => {
    if (!esDueño) return;
    evento.preventDefault();
    actualizarDatoPago(campo, evento.key.length === 1 ? evento.key.toUpperCase() : evento.key);
  };

  const manejarLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!esDueño) return;
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onloadend = () => setInputLogo(lector.result as string);
    lector.readAsDataURL(archivo);
  };

  const seleccionarCarpeta = () => {
    if (!esDueño) return;
    inputCarpetaRef.current?.click();
  };

  const indexarCarpetaImagenes = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    if (!esDueño) return;
    const archivos = Array.from(evento.target.files ?? []).filter((archivo) => archivo.type.startsWith("image/"));
    evento.target.value = "";
    if (archivos.length === 0) {
      setAviso({ titulo: "Carpeta vacía", mensaje: "La carpeta seleccionada no contiene archivos de imagen compatibles." });
      return;
    }

    try {
      for (const archivo of archivos) await guardarImagenLocal(archivo.name, archivo);
      const nombreCarpeta = archivos[0].webkitRelativePath.split("/")[0] || archivos[0].name;
      await setDirectorioImagenes(nombreCarpeta, null);
      setAviso({
        titulo: "Carpeta de imágenes lista",
        mensaje: `Se indexaron ${archivos.length} imágenes en este dispositivo. Repite este paso en cada equipo después de copiar la misma carpeta.`
      });
    } catch (error) {
      console.error("No se pudo indexar la carpeta de imágenes:", error);
      setAviso({
        titulo: "Error al preparar imágenes",
        mensaje: `No se pudieron guardar las imágenes localmente. ${error instanceof Error ? error.message : String(error)}`
      });
    }
  };

  const importarExcel = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    if (!esDueño) return;
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    
    setImportando(true);
    try {
      const nuevos = await leerProductosExcel(archivo, productos);
      
      const nombresExistentes = new Set(productos.map(p => p.nombre.trim().toLowerCase()));
      const productosAImportar = nuevos.filter(p => !nombresExistentes.has(p.nombre.trim().toLowerCase()));
      const omitidos = nuevos.length - productosAImportar.length;

      for (const producto of productosAImportar) {
        await agregarProducto(producto);
      }
      
      let mensajeFinal = productosAImportar.length > 0 
        ? `Se importaron ${productosAImportar.length} productos correctamente.` 
        : "No se encontró ningún producto nuevo.";
        
      if (omitidos > 0) {
        mensajeFinal += ` Se omitieron ${omitidos} producto(s) porque el nombre ya existía en tu inventario.`;
      }

      setAviso({ 
        titulo: productosAImportar.length > 0 ? "Importación completada" : "Sin productos nuevos", 
        mensaje: mensajeFinal 
      });
      
    } catch {
      setAviso({ titulo: "Error", mensaje: "Verifica que sea un documento Excel válido (.xlsx o .xls)." });
    } finally {
      setImportando(false);
    }
  };

  const manejarExportarInventario = () => {
    if (!esDueño) return;

    try {
      exportarInventarioExcel(productos, categorias, nombreTienda);
      setAviso({
        titulo: "Exportación completada",
        mensaje: `Se exportaron ${productos.length} productos con sus categorías y lotes.`,
      });
    } catch (error) {
      console.error("No se pudo exportar el inventario a Excel:", error);
      setAviso({
        titulo: "Error al exportar",
        mensaje: `No se pudo generar el archivo de inventario. ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  };

  return (
    <>
      <div className={cn("efecto-cristal p-6 rounded-2xl border flex flex-col gap-4 transition-all", !puedeEditarTicket && !esDueño ? "opacity-75 border-slate-200 pointer-events-none" : "border-slate-200/50 dark:border-white/10")}>
        <h2 className="text-lg font-bold flex items-center gap-1 text-slate-900 dark:text-slate-100"><Store size={20} className="text-emerald-600 dark:text-emerald-400" /> Datos de la Tienda <AyudaContextual etiqueta="Datos de la tienda" texto="Edita el nombre, dirección, logo y mensaje que aparece al pie de los tickets. El logo debe cargarse en cada dispositivo porque no se sincroniza con la nube." /></h2>
        <form onSubmit={manejarGuardarTienda} className="flex flex-col gap-4">
          <div className="flex gap-4 items-start">
            <div className="w-24 h-24 shrink-0 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 relative flex items-center justify-center bg-slate-50 dark:bg-slate-900">
              {inputLogo ? (
                <><img src={inputLogo} alt="Logo" className="w-full h-full object-contain p-1" />
                  {esDueño && <button type="button" onClick={() => setInputLogo("")} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-md hover:bg-red-600"><Trash2 size={12} /></button>}
                </>
              ) : <ImageIcon size={32} className="text-slate-400" />}
            </div>
            <div className="flex flex-col flex-1 gap-2">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Logo de la tienda</label>
              {esDueño && (
                <label className="cursor-pointer bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-sm text-center font-medium hover:bg-slate-50 dark:hover:bg-slate-700 w-fit text-slate-900 dark:text-slate-100">
                  Subir Imagen <input type="file" accept="image/*" onChange={manejarLogo} className="hidden" />
                </label>
              )}
              <p className="text-[10px] text-amber-600 flex gap-1 items-start mt-1"><AlertTriangle size={12} className="shrink-0 mt-0.5" /> Considera que el logo se imprimirá en cada ticket. Debes subirlo en cada dispositivo, ya que la imagen no se guarda en la nube.</p>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300">Nombre del Negocio</label>
            <input type="text" disabled={!esDueño} value={inputNombre} onChange={(e) => setInputNombre(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300">Dirección de la Tienda</label>
            <textarea disabled={!esDueño} value={inputDireccion} onChange={(e) => setInputDireccion(e.target.value)} rows={2} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500 text-sm resize-none text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300">Mensaje al pie del ticket</label>
            <textarea disabled={!puedeEditarTicket} value={inputMensaje} onChange={(e) => setInputMensaje(e.target.value)} rows={2} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500 text-sm resize-none text-slate-900 dark:text-slate-100" />
          </div>
          {(esDueño || puedeEditarTicket) && (
            <button type="submit" disabled={guardandoTienda} className="self-end flex items-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-white px-6 py-2.5 rounded-xl font-medium text-sm">
              {guardandoTienda ? <Save size={16} className="animate-pulse" /> : guardadoTienda ? <CheckCircle2 size={16} className="text-emerald-400" /> : <Save size={16} />} {guardandoTienda ? "Guardando..." : guardadoTienda ? "Guardado" : "Guardar"}
            </button>
          )}
        </form>
      </div>

      <div className={cn("efecto-cristal p-6 rounded-2xl border flex flex-col gap-4 transition-all", !esDueño ? "opacity-75 border-slate-200 pointer-events-none" : "border-slate-200/50 dark:border-white/10")}>
        <h2 className="text-lg font-bold border-b border-slate-200 dark:border-white/10 pb-3 text-slate-900 dark:text-slate-100 flex items-center gap-1">Atajos y Métodos de pago <AyudaContextual etiqueta="Atajos y métodos de pago" texto="Configura las teclas rápidas de cobro y de cada método de pago, así como los datos que se muestran para pagos por transferencia. El mensaje se utiliza como confirmación después de registrar el pago. También puedes habilitar la Libreta de Fiados, guardar ventas pendientes de pago y definir quiénes pueden acceder; las cuentas fiadas se almacenan localmente en este equipo." /></h2>
         <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl text-xs border border-blue-100 dark:border-blue-800/30"><Info size={18} className="shrink-0" /><p>No se recomienda usar la tecla Enter, ya que crea conflictos con el lector escáner.</p></div>
        <form onSubmit={manejarGuardarPagos} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex flex-col">
              Cobro General
              <input type="text" readOnly disabled={!esDueño} value={teclaTemporal} onKeyDown={(e) => { e.preventDefault(); setTeclaTemporal(e.key.length === 1 ? e.key.toUpperCase() : e.key); setCambiosPago(true); }} onFocus={(e) => e.currentTarget.select()} className="mt-1 w-full rounded-lg border border-emerald-300 dark:border-emerald-700/50 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-2 text-center text-lg font-bold text-emerald-800 dark:text-emerald-300 outline-none focus:ring-2 focus:ring-emerald-500" />
            </label>
            {(["teclaEfectivo", "teclaTarjeta", "teclaTransferencia", "teclaCodi", "teclaMercadoPago", "teclaFiado"] as const).map((campo) => (
              <label key={campo} className="text-xs font-medium text-slate-600 dark:text-slate-400 flex flex-col">
                {campo === "teclaEfectivo" ? "Efectivo" : campo === "teclaTarjeta" ? "Tarjeta" : campo === "teclaTransferencia" ? "Transferencia" : campo === "teclaCodi" ? "QR CoDi" : campo === "teclaMercadoPago" ? "Mercado Pago" : "Fiado"}
                <input readOnly disabled={!esDueño} value={formPago[campo]} onKeyDown={(e) => capturarTeclaPago(campo, e)} onFocus={(e) => e.currentTarget.select()} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-2 py-2 text-center text-lg font-bold text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500" />
              </label>
            ))}
          </div>
          <h3 className="pt-2 text-sm font-bold text-slate-900 dark:text-slate-100">Datos de transferencia</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(["bancoTransferencia", "titularTransferencia", "cuentaTransferencia"] as const).map((campo) => (
              <input key={campo} disabled={!esDueño} value={formPago[campo]} onChange={(e) => actualizarDatoPago(campo, e.target.value)} placeholder={campo} className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500" />
            ))}
          </div>
          <input disabled={!esDueño} value={formPago.mensajePago} onChange={(e) => actualizarDatoPago("mensajePago", e.target.value)} placeholder="Mensaje después del pago" className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500" />
          
          {/* ACTIVAR FIADOS */}
          <div className="mt-2 flex items-center justify-between bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-white/10">
            <div className="pr-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Habilitar Libreta de Fiados
              </h3>
              <p className="text-xs text-slate-500 mt-1">Activa la opción de cobrar "Fiado". La libreta y sus deudas solo se guardan en este equipo y no se suben a la nube. Puedes elegir quién tiene acceso aquí o asignar el permiso individualmente en la sección Equipo.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={habilitarFiados}
              aria-label="Habilitar Libreta de Fiados"
              disabled={!esDueño}
              onClick={() => void setHabilitarFiados(!habilitarFiados)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                habilitarFiados ? "bg-emerald-600" : "bg-slate-200 dark:bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "inline-block h-5 w-5 transform rounded-full border border-slate-300 bg-white transition-transform dark:border-slate-600",
                  habilitarFiados ? "translate-x-5" : "translate-x-0.5"
                )}
              />
            </button>
          </div>

          {habilitarFiados && (
            <label className="flex flex-col gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Acceso a fiados
              <select
                disabled={!esDueño}
                value={modoAccesoFiados}
                onChange={(e) => setModoAccesoFiados(e.target.value as "TODOS" | "MANUAL")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal dark:border-white/10 dark:bg-slate-950"
              >
                <option value="TODOS">Todos pueden dar fiado y consultar la libreta</option>
                <option value="MANUAL">Elegir manualmente en la sección Equipo</option>
              </select>
              <span className="font-normal text-slate-500">
                {modoAccesoFiados === "TODOS"
                  ? "Todos los trabajadores pueden dar fiado y ver la libreta."
                  : "En Equipo, activa “Permitir dar fiado y consultar la libreta” para cada trabajador autorizado."}
              </span>
            </label>
          )}

          {esDueño && cambiosPago && (
            <button type="submit" className="self-end mt-2 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm">
              {guardadoPago ? <CheckCircle2 size={16} /> : <Save size={16} />} {guardadoPago ? "Guardado" : "Guardar Cambios"}
            </button>
          )}
        </form>
      </div>

      <div className={cn("efecto-cristal p-6 rounded-2xl border flex flex-col gap-4 transition-all", !esDueño ? "opacity-75 border-slate-200 pointer-events-none" : "border-slate-200/50 dark:border-white/10")}>
        <h2 className="text-lg font-bold flex items-center gap-1 border-b border-slate-200 dark:border-white/10 pb-3 text-slate-900 dark:text-slate-100"><HardDrive size={20} className="text-blue-600 dark:text-blue-400" /> Directorio de imágenes <AyudaContextual etiqueta="Directorio de imágenes" texto="Copia la misma carpeta de imágenes a cada dispositivo y selecciónala aquí. Las imágenes se indexan solo en el almacenamiento local de este dispositivo." /></h2>
        <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl text-xs border border-blue-100 dark:border-blue-800/30"><Info size={18} className="shrink-0" /><p>Las imágenes no se suben a Supabase. Selecciona la carpeta copiada en cada dispositivo para indexarlas localmente. El producto solo conserva una referencia con su ID y el nombre original del archivo.</p></div>
        <input
          type="file"
          multiple
          onChange={indexarCarpetaImagenes}
          className="hidden"
          ref={(elemento) => {
            inputCarpetaRef.current = elemento;
            elemento?.setAttribute("webkitdirectory", "");
          }}
        />
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-2">
          {esDueño && <button onClick={seleccionarCarpeta} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-medium text-sm"><FolderOpen size={16} /> Elegir Carpeta</button>}
          <div className="flex-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 w-full"><span className="text-sm font-mono text-slate-600 dark:text-slate-400 truncate block">{directorioImagenes || "Ninguna carpeta seleccionada"}</span></div>
        </div>
      </div>

      <div className={cn("efecto-cristal p-6 rounded-2xl border flex flex-col gap-4 transition-all", !esDueño ? "opacity-75 border-slate-200 pointer-events-none" : "border-slate-200/50 dark:border-white/10")}>
        <h2 className="text-lg font-bold flex items-center gap-1 border-b border-slate-200 dark:border-white/10 pb-3 text-slate-900 dark:text-slate-100"><FileSpreadsheet size={20} className="text-emerald-600 dark:text-emerald-400" /> Inventario en Excel <AyudaContextual etiqueta="Inventario en Excel" texto="Exporta el inventario completo en hojas separadas por categoría o importa productos desde una hoja de cálculo compatible." /></h2>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800/30">
          <div>
            <p className="text-sm font-bold text-blue-900 dark:text-blue-200">Exportar inventario completo</p>
            <p className="text-xs text-blue-800 dark:text-blue-300 mt-1">Incluye todos los productos, hojas por categoría, productos sin categoría y detalle de lotes. No incluye imágenes.</p>
          </div>
          {esDueño && (
            <button
              type="button"
              onClick={manejarExportarInventario}
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition-colors"
            >
              <Download size={16} /> Descargar inventario
            </button>
          )}
        </div>
        
        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 rounded-xl text-sm border border-emerald-200 dark:border-emerald-800/30">
          <Info size={20} className="shrink-0 mt-0.5" />
          <div className="flex flex-col gap-2">
            <p>Sube un archivo Excel (.xlsx o .xls) con tu catálogo de productos. El sistema <strong>ignorará automáticamente</strong> los productos cuyo nombre ya exista en tu inventario para no duplicar información.</p>
            <div>
              <strong className="block text-xs uppercase tracking-wider mb-1 mt-2 text-emerald-700 dark:text-emerald-400">Columnas en la fila de encabezado de tu Excel:</strong>
              <ul className="list-disc list-inside text-xs space-y-1 opacity-90">
                <li><strong>Obligatorias:</strong> Nombre, Precio</li>
                <li><strong>Opcionales:</strong> Código de Barras (se autogenera si está vacío), Categoría, Unidad (pieza, kg, g, litro, ml, mg, paquete, sobre, docena), Stock, Costo, Descripción</li>
              </ul>
            </div>
          </div>
        </div>

        {esDueño && (
          importando ? (
            <div className="w-full mt-2 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-white/10"><div className="flex justify-between text-xs mb-2 text-slate-900 dark:text-slate-100"><span>Importando...</span><span className="text-emerald-600 dark:text-emerald-400 animate-pulse">Espera</span></div><div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2"><div className="bg-emerald-500 h-2 w-full animate-pulse"></div></div></div>
          ) : (
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white shadow-md hover:bg-emerald-700 transition-colors">
              <FileSpreadsheet size={18} /> Seleccionar archivo y subir
              <input type="file" accept=".xlsx,.xls" onChange={importarExcel} disabled={!esDueño} className="hidden" />
            </label>
          )
        )}
      </div>
    </>
  );
}