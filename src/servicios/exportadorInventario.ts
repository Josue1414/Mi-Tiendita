import * as XLSX from "xlsx";
import { precioVenta, type Categoria, type Producto } from "../tipos/producto";

const ENCABEZADOS_PRODUCTOS = [
  "ID del producto",
  "Nombre",
  "Código de barras",
  "Precio real",
  "Precio al público",
  "Descripción",
  "Categoría",
  "Ubicación",
  "Paquete",
  "Unidad",
  "Controla stock",
  "Cantidad actual",
  "Stock mínimo",
  "Descuento (%)",
  "Costo",
  "Activo",
  "Requiere autorización",
  "Requiere PIN",
  "Mensaje de autorización",
  "Permite foto de autorización",
  "Equivalencia litros báscula",
];

const ENCABEZADOS_LOTES = [
  "ID del producto",
  "Nombre del producto",
  "Categoría",
  "ID del lote",
  "Cantidad",
  "Fecha de caducidad",
  "Días de alerta",
  "Fecha de ingreso",
  "Agregado por",
  "Editado por",
  "Fecha de edición",
];

const ANCHOS_COLUMNAS_PRODUCTOS = [
  14, 30, 18, 16, 18, 38, 20, 26, 18, 12, 16, 16, 14, 16, 14, 12, 24, 16, 32, 28, 26,
].map((wch) => ({ wch }));

const ANCHOS_COLUMNAS_LOTES = [
  14, 30, 20, 14, 14, 20, 16, 20, 22, 22, 20,
].map((wch) => ({ wch }));

const crearNombreHojaUnico = (nombre: string, usados: Set<string>) => {
  const base = nombre
    .replace(/[\\/?*:[\]]/g, " ")
    .replace(/^'+|'+$/g, "")
    .trim()
    .slice(0, 31) || "Categoría";

  let nombreFinal = base;
  let sufijo = 2;
  while (usados.has(nombreFinal.toLocaleLowerCase())) {
    const textoSufijo = ` (${sufijo})`;
    nombreFinal = `${base.slice(0, 31 - textoSufijo.length)}${textoSufijo}`;
    sufijo += 1;
  }

  usados.add(nombreFinal.toLocaleLowerCase());
  return nombreFinal;
};

const filaProducto = (producto: Producto): (string | number | boolean)[] => [
  producto.id,
  producto.nombre,
  producto.codigo_barras,
  producto.precio,
  precioVenta(producto),
  producto.descripcion,
  producto.categoria,
  producto.ubicacion ?? "",
  producto.paquete ?? "",
  producto.unidad,
  producto.controla_stock,
  producto.stock_actual,
  producto.stock_minimo,
  producto.descuento_porcentaje,
  producto.costo,
  producto.activo,
  producto.requiere_autorizacion ?? false,
  producto.requiere_pin_autorizacion ?? false,
  producto.mensaje_autorizacion ?? "",
  producto.permite_foto_autorizacion ?? false,
  producto.bascula_equivalencia_litros ?? false,
];

export function exportarInventarioExcel(productos: Producto[], categorias: Categoria[], nombreTienda: string) {
  const libro = XLSX.utils.book_new();
  const nombresHojas = new Set<string>();
  const hojaGeneral = crearNombreHojaUnico("Inventario completo", nombresHojas);
  const hojaLotes = crearNombreHojaUnico("Lotes", nombresHojas);

  const agregarHojaProductos = (nombre: string, lista: Producto[]) => {
    const filas = lista.map(filaProducto);
    const hoja = XLSX.utils.aoa_to_sheet([ENCABEZADOS_PRODUCTOS, ...filas]);
    hoja["!cols"] = ANCHOS_COLUMNAS_PRODUCTOS;
    XLSX.utils.book_append_sheet(
      libro,
      hoja,
      nombre,
    );
  };

  agregarHojaProductos(hojaGeneral, productos);

  const filasLotes = productos.flatMap((producto) =>
    (producto.lotes ?? []).map((lote) => [
      producto.id,
      producto.nombre,
      producto.categoria,
      lote.id,
      lote.cantidad,
      lote.fecha_caducidad ?? "",
      lote.dias_alerta ?? "",
      lote.fecha_ingreso,
      lote.agregado_por,
      lote.editado_por ?? "",
      lote.fecha_edicion ?? "",
    ]),
  );
  const hojaLotesDatos = XLSX.utils.aoa_to_sheet([ENCABEZADOS_LOTES, ...filasLotes]);
  hojaLotesDatos["!cols"] = ANCHOS_COLUMNAS_LOTES;
  XLSX.utils.book_append_sheet(libro, hojaLotesDatos, hojaLotes);

  const nombresCategorias = new Set<string>();
  for (const categoria of categorias) {
    const nombre = categoria.nombre.trim();
    if (nombre) nombresCategorias.add(nombre);
  }
  for (const producto of productos) {
    const nombre = producto.categoria?.trim();
    if (nombre) nombresCategorias.add(nombre);
  }

  for (const nombreCategoria of nombresCategorias) {
    const productosCategoria = productos.filter(
      (producto) => producto.categoria?.trim() === nombreCategoria,
    );
    agregarHojaProductos(
      crearNombreHojaUnico(nombreCategoria, nombresHojas),
      productosCategoria,
    );
  }

  agregarHojaProductos(
    crearNombreHojaUnico("Sin categoría", nombresHojas),
    productos.filter((producto) => !producto.categoria?.trim()),
  );

  const fecha = new Date();
  const fechaArchivo = [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, "0"),
    String(fecha.getDate()).padStart(2, "0"),
  ].join("-");
  const nombreArchivo = Array.from(nombreTienda)
    .filter((caracter) => caracter.charCodeAt(0) >= 32 && !/[<>:"/\\|?*]/.test(caracter))
    .join("")
    .trim()
    .replace(/[. ]+$/g, "") || "Mi Tienda";
  XLSX.writeFile(libro, `${nombreArchivo}_Inventario_${fechaArchivo}.xlsx`);
}
