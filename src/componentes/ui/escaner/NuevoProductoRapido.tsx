// src/componentes/ui/escaner/NuevoProductoRapido.tsx
import { useState } from "react";
import { LoaderCircle, PackagePlus } from "lucide-react";
import { useEstadoConfiguracion } from "../../../estado/estadoConfiguracion";
import { useEstadoInventario } from "../../../estado/estadoInventario";
import { useEstadoNavegacion } from "../../../estado/estadoNavegacion";
import { useEstadoTrabajadores } from "../../../estado/estadoTrabajadores";
import { guardarImagenLocal } from "../../../servicios/baseDatosLocal";
import type { Producto } from "../../../tipos/producto";
import { ajustarLotes } from "../../../utilidades/lotes";
import { generarCodigoCorto, generarCodigoEAN13, generarCodigoNumerico } from "../../../utilidades/codigoBarras";
import { crearIdentificadorUnico } from "../../../utilidades/identificador";
import { UNIDADES_GRANEL, UNIDADES_MEDIDA_PREDEFINIDAS } from "../../../utilidades/unidadesMedida";
import CampoFecha from "../CampoFecha";
import CapturaFotoProducto from "./CapturaFotoProducto";

type ModoVenta = "PIEZA" | "GRANEL";
type FormatoCodigo = "EAN13" | "CORTO" | "NUMERICO";

interface PropsNuevoProductoRapido {
  alCerrar: () => void;
}

const MENSAJE_AUTORIZACION_PREDETERMINADO = "Se requiere receta o autorización para vender este producto.";

export default function NuevoProductoRapido({ alCerrar }: PropsNuevoProductoRapido) {
  const { productos, categorias, agregarProducto } = useEstadoInventario();
  const trabajadorActivo = useEstadoTrabajadores((estado) => estado.trabajadorActivo);
  const diasAlertaCaducidad = useEstadoConfiguracion((estado) => estado.diasAlertaCaducidad);
  const setSeccionActual = useEstadoNavegacion((estado) => estado.setSeccionActual);
  const esDueno = trabajadorActivo?.rol === "DUENO";
  const esSupervisor = trabajadorActivo?.rol === "SUPERVISOR";
  const puedeEditar = Boolean(esDueno || esSupervisor || trabajadorActivo?.permisos?.editarProductos);
  const puedeEditarPrecio = Boolean(
    esDueno
    || (esSupervisor && trabajadorActivo?.permisos?.cambiarPrecios)
    || (trabajadorActivo?.rol === "TRABAJADOR" && trabajadorActivo.permisos?.editarProductos)
  );

  const generarCodigoUnico = (formato: FormatoCodigo): string => {
    const generar = formato === "CORTO"
      ? generarCodigoCorto
      : formato === "NUMERICO"
        ? generarCodigoNumerico
        : generarCodigoEAN13;
    let codigo = generar();
    while (productos.some((producto) => producto.codigo_barras.trim() === codigo)) {
      codigo = generar();
    }
    return codigo;
  };

  const [foto, setFoto] = useState<File | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [nombre, setNombre] = useState("");
  const [codigo, setCodigo] = useState(() => generarCodigoUnico("EAN13"));
  const [codigoAutomatico, setCodigoAutomatico] = useState(true);
  const [formatoCodigo, setFormatoCodigo] = useState<FormatoCodigo>("EAN13");
  const [modoVenta, setModoVenta] = useState<ModoVenta>("PIEZA");
  const [unidad, setUnidad] = useState<Producto["unidad"]>("PIEZA");
  const [controlaStock, setControlaStock] = useState(true);
  const [stock, setStock] = useState("");
  const [fechaCaducidad, setFechaCaducidad] = useState("");
  const [precio, setPrecio] = useState("");
  const [costo, setCosto] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [stockMinimo, setStockMinimo] = useState("5");
  const [descuento, setDescuento] = useState("0");
  const [requiereAutorizacion, setRequiereAutorizacion] = useState(false);
  const [requierePinAutorizacion, setRequierePinAutorizacion] = useState(false);
  const [mensajeAutorizacion, setMensajeAutorizacion] = useState(MENSAJE_AUTORIZACION_PREDETERMINADO);
  const [basculaEquivalenciaLitros, setBasculaEquivalenciaLitros] = useState(false);

  const seleccionarFoto = (archivo: File | null) => {
    setFoto(archivo);
    setError("");
  };

  const cambiarModoVenta = (modo: ModoVenta) => {
    setModoVenta(modo);
    const nuevoFormato: FormatoCodigo = modo === "GRANEL" ? "CORTO" : "EAN13";
    setUnidad(modo === "GRANEL" ? "KG" : "PIEZA");
    setFormatoCodigo(nuevoFormato);
    if (codigoAutomatico) setCodigo(generarCodigoUnico(nuevoFormato));
  };

  const generarCodigoSeleccionado = (formato: FormatoCodigo) => {
    setFormatoCodigo(formato);
    setCodigo(generarCodigoUnico(formato));
    setCodigoAutomatico(true);
  };

  const guardarProducto = async (abrirEditorCompleto: boolean) => {
    const nombreProducto = nombre.trim();
    const codigoProducto = codigo.trim();
    const precioProducto = Number(precio);
    const costoProducto = Number(costo || "0");
    const stockProducto = controlaStock ? Number(stock || "0") : 0;
    const stockMinimoProducto = Number(stockMinimo || "0");
    const descuentoProducto = Number(descuento || "0");

    if (!puedeEditar) {
      setError("Tu usuario no tiene permiso para crear productos.");
      return;
    }
    if (!puedeEditarPrecio) {
      setError("Tu usuario no tiene permiso para definir el precio de este producto.");
      return;
    }
    if (!nombreProducto || !codigoProducto || !Number.isFinite(precioProducto) || precioProducto <= 0) {
      setError("Completa el nombre, el código y un precio mayor a cero.");
      return;
    }
    if (
      !Number.isFinite(costoProducto) || costoProducto < 0
      || !Number.isFinite(stockProducto) || stockProducto < 0
      || !Number.isFinite(stockMinimoProducto) || stockMinimoProducto < 0
      || !Number.isFinite(descuentoProducto) || descuentoProducto < 0 || descuentoProducto > 100
    ) {
      setError("Revisa el stock, costo, stock mínimo y descuento.");
      return;
    }
    if (productos.some((producto) => producto.codigo_barras.trim() === codigoProducto)) {
      setError(`El código ${codigoProducto} ya está asignado a otro producto.`);
      return;
    }

    setGuardando(true);
    setError("");
    try {
      const id = crearIdentificadorUnico();
      const nombreArchivo = foto
        ? `${id}__${foto.name.replace(/[\\/:*?"<>|]+/g, "_") || "foto-producto.jpg"}`
        : undefined;
      if (foto && nombreArchivo) await guardarImagenLocal(nombreArchivo, foto);

      const producto: Producto = {
        id,
        nombre: nombreProducto,
        codigo_barras: codigoProducto,
        descripcion: descripcion.trim(),
        categoria,
        ubicacion: ubicacion.trim(),
        stock_actual: stockProducto,
        stock_minimo: stockMinimoProducto,
        controla_stock: controlaStock,
        unidad,
        precio: precioProducto,
        costo: costoProducto,
        descuento_porcentaje: descuentoProducto,
        activo: true,
        imagen_archivo: nombreArchivo,
        requiere_autorizacion: requiereAutorizacion,
        requiere_pin_autorizacion: requiereAutorizacion && requierePinAutorizacion,
        mensaje_autorizacion: requiereAutorizacion ? mensajeAutorizacion.trim() : "",
        permite_foto_autorizacion: requiereAutorizacion,
        bascula_equivalencia_litros: modoVenta === "GRANEL"
          && (unidad === "LITRO" || unidad === "MILILITRO")
          && basculaEquivalenciaLitros,
        lotes: controlaStock && stockProducto > 0
          ? ajustarLotes([], stockProducto, {
            fechaCaducidad,
            agregadoPor: trabajadorActivo?.nombre ?? "Sistema",
            diasAlerta: diasAlertaCaducidad,
          })
          : [],
      };

      await agregarProducto(producto);
      if (abrirEditorCompleto) setSeccionActual("nuevo-producto", id);
      alCerrar();
    } catch (errorGuardando: unknown) {
      console.error("No se pudo guardar el producto desde el escáner:", errorGuardando);
      setError(errorGuardando instanceof Error
        ? errorGuardando.message
        : "No se pudo guardar el producto. Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const unidadesDisponibles = UNIDADES_MEDIDA_PREDEFINIDAS.filter((item) =>
    modoVenta === "GRANEL"
      ? UNIDADES_GRANEL.includes(item.valor)
      : !UNIDADES_GRANEL.includes(item.valor)
  );

  if (!mostrarFormulario) {
    return (
      <div className="space-y-4 p-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Toma una foto del producto o elige una imagen para empezar a registrarlo.
        </p>
        <CapturaFotoProducto
          foto={foto}
          alSeleccionar={seleccionarFoto}
          vista="inicio"
          alContinuar={() => setMostrarFormulario(true)}
        />
      </div>
    );
  }

  const campo = "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-slate-950 dark:text-white";

  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        void guardarProducto(false);
      }}
      className="space-y-4 p-4"
    >
      <CapturaFotoProducto foto={foto} alSeleccionar={seleccionarFoto} vista="resumen" />

      {!puedeEditar && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          Tu usuario no tiene permiso para crear productos.
        </p>
      )}
      {puedeEditar && !puedeEditarPrecio && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          Tu usuario no tiene permiso para definir precios. Solicita acceso a un Dueño o Supervisor autorizado.
        </p>
      )}

      <div className="space-y-3">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
          Nombre del producto *
          <input
            required
            autoFocus
            disabled={!puedeEditar || guardando}
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            className={`${campo} mt-1`}
            placeholder="Ej. Café molido"
          />
        </label>

        <div>
          <label htmlFor="codigo-nuevo-rapido" className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Código de barras *
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="codigo-nuevo-rapido"
              required
              disabled={!puedeEditar || guardando}
              value={codigo}
              onChange={(evento) => {
                setCodigo(evento.target.value);
                setCodigoAutomatico(false);
              }}
              className={`${campo} min-w-0 flex-1 font-mono`}
              placeholder="Escribe o genera un código"
            />
            <select
              aria-label="Generar formato de código"
              disabled={!puedeEditar || guardando}
              value={formatoCodigo}
              onChange={(evento) => generarCodigoSeleccionado(evento.target.value as FormatoCodigo)}
              className="max-w-24 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
            >
              {modoVenta === "GRANEL" ? (
                <option value="CORTO">Corto</option>
              ) : (
                <>
                  <option value="EAN13">EAN-13</option>
                  <option value="CORTO">Corto</option>
                  <option value="NUMERICO">Numérico</option>
                </>
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Precio de venta *
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              disabled={!puedeEditarPrecio || guardando}
              value={precio}
              onChange={(evento) => setPrecio(evento.target.value)}
              className={`${campo} mt-1`}
              placeholder="0.00"
            />
          </label>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Costo real
            <input
              type="number"
              min="0"
              step="0.01"
              disabled={!puedeEditarPrecio || guardando}
              value={costo}
              onChange={(evento) => setCosto(evento.target.value)}
              className={`${campo} mt-1`}
              placeholder="0.00"
            />
          </label>
        </div>

        <div>
          <span className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Tipo de venta</span>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(["PIEZA", "GRANEL"] as const).map((modo) => (
              <button
                key={modo}
                type="button"
                disabled={!puedeEditar || guardando}
                onClick={() => cambiarModoVenta(modo)}
                className={`rounded-lg px-2 py-2 text-xs font-bold ${modoVenta === modo ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300" : "text-slate-500"}`}
              >
                {modo === "PIEZA" ? "Por pieza / normal" : "A granel"}
              </button>
            ))}
          </div>
        </div>

        {controlaStock && (
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Stock inicial
              <input
                type="number"
                min="0"
                step={modoVenta === "GRANEL" ? "0.001" : "1"}
                disabled={!puedeEditar || guardando}
                value={stock}
                onChange={(evento) => setStock(evento.target.value)}
                className={`${campo} mt-1`}
                placeholder="0"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Unidad
              <select
                disabled={!puedeEditar || guardando}
                value={unidad}
                onChange={(evento) => setUnidad(evento.target.value)}
                className={`${campo} mt-1`}
              >
                {unidadesDisponibles.map((item) => (
                  <option key={item.valor} value={item.valor}>{item.nombre}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        {controlaStock && Number(stock) > 0 && (
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Fecha de vencimiento del lote
            <CampoFecha
              value={fechaCaducidad}
              onChange={setFechaCaducidad}
              maxYear={2100}
              className={`${campo} mt-1`}
              aria-label="Fecha de vencimiento del lote inicial"
            />
          </label>
        )}

        <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/10 dark:text-slate-300">
          Controlar existencias
          <input
            type="checkbox"
            checked={controlaStock}
            disabled={!puedeEditar || guardando}
            onChange={(evento) => setControlaStock(evento.target.checked)}
            className="h-4 w-4 accent-emerald-600"
          />
        </label>
      </div>

      <details className="group rounded-xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
        <summary className="cursor-pointer rounded-xl bg-emerald-50/60 px-3 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-emerald-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 group-open:rounded-b-none dark:bg-emerald-950/20 dark:text-slate-200 dark:hover:bg-emerald-950/40">
          Opciones adicionales
        </summary>
        <div className="space-y-3 border-t border-slate-200 p-3 dark:border-white/10">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Categoría
            <select disabled={!puedeEditar || guardando} value={categoria} onChange={(evento) => setCategoria(evento.target.value)} className={`${campo} mt-1`}>
              <option value="">Sin categoría</option>
              {categorias.map((item) => <option key={item.id} value={item.nombre}>{item.nombre}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Descripción
            <textarea disabled={!puedeEditar || guardando} value={descripcion} onChange={(evento) => setDescripcion(evento.target.value)} rows={2} className={`${campo} mt-1 resize-none`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Ubicación
              <input disabled={!puedeEditar || guardando} value={ubicacion} onChange={(evento) => setUbicacion(evento.target.value)} className={`${campo} mt-1`} placeholder="Estante o pasillo" />
            </label>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Stock mínimo
              <input type="number" min="0" step="1" disabled={!puedeEditar || guardando} value={stockMinimo} onChange={(evento) => setStockMinimo(evento.target.value)} className={`${campo} mt-1`} />
            </label>
          </div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Descuento (%)
            <input type="number" min="0" max="100" step="0.1" disabled={!puedeEditarPrecio || guardando} value={descuento} onChange={(evento) => setDescuento(evento.target.value)} className={`${campo} mt-1`} />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Requiere autorización para vender
            <input type="checkbox" checked={requiereAutorizacion} disabled={!puedeEditar || guardando} onChange={(evento) => setRequiereAutorizacion(evento.target.checked)} className="h-4 w-4 accent-emerald-600" />
          </label>
          {requiereAutorizacion && (
            <div className="space-y-3">
              <input disabled={!puedeEditar || guardando} value={mensajeAutorizacion} onChange={(evento) => setMensajeAutorizacion(evento.target.value)} className={campo} placeholder="Mensaje de autorización" />
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={requierePinAutorizacion} disabled={!puedeEditar || guardando} onChange={(evento) => setRequierePinAutorizacion(evento.target.checked)} className="h-4 w-4 accent-emerald-600" />
                Solicitar PIN de Supervisor o Dueño
              </label>
            </div>
          )}
          {modoVenta === "GRANEL" && (unidad === "LITRO" || unidad === "MILILITRO") && (
            <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={basculaEquivalenciaLitros} disabled={!puedeEditar || guardando} onChange={(evento) => setBasculaEquivalenciaLitros(evento.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
              Permitir lectura en báscula como 1 kg = 1 litro
            </label>
          )}
        </div>
      </details>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="submit"
          disabled={!puedeEditar || guardando}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {guardando ? <LoaderCircle size={16} className="animate-spin" /> : <PackagePlus size={16} />}
          Crear producto
        </button>
        <button
          type="button"
          disabled={!puedeEditar || guardando}
          onClick={() => void guardarProducto(true)}
          className="rounded-xl border border-emerald-200 px-3 py-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-800/50 dark:text-emerald-300 dark:hover:bg-emerald-900/20"
        >
          {guardando ? "Guardando..." : "Crear y abrir editor"}
        </button>
      </div>
    </form>
  );
}
