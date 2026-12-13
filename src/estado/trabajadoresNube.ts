// src/estado/trabajadoresNube.ts
import { descifrarPin } from "../utilidades/seguridad";
import type { HorarioSemanal, PermisosTrabajador, Trabajador } from "./estadoTrabajadores";

type RegistroNube = Record<string, unknown>;

const esRegistroNube = (valor: unknown): valor is RegistroNube =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

const leerBooleanoOpcional = (registro: RegistroNube, clave: string): boolean | undefined => {
  const valor = registro[clave];
  return typeof valor === "boolean" ? valor : undefined;
};

const leerPermisosNube = (valor: unknown): PermisosTrabajador => {
  const datos = esRegistroNube(valor) ? valor : {};
  return {
    editarProductos: datos.editarProductos === true,
    eliminarProductos: datos.eliminarProductos === true,
    actualizarStockCodigo: datos.actualizarStockCodigo === true,
    cambiarHorarios: leerBooleanoOpcional(datos, "cambiarHorarios"),
    hacerCancelaciones: leerBooleanoOpcional(datos, "hacerCancelaciones"),
    cambiarInfoTicket: leerBooleanoOpcional(datos, "cambiarInfoTicket"),
    cambiarPrecios: leerBooleanoOpcional(datos, "cambiarPrecios"),
    verSalarios: leerBooleanoOpcional(datos, "verSalarios"),
    permisoFiados: leerBooleanoOpcional(datos, "permisoFiados"),
    soloEstacionPesaje: leerBooleanoOpcional(datos, "soloEstacionPesaje")
  };
};

const leerHorarioNube = (valor: unknown): HorarioSemanal | undefined => {
  if (!esRegistroNube(valor)) return undefined;
  const { tipo, diasTrabajo, general: generalValor, especifico: especificoValor } = valor;
  if (
    (tipo !== "GENERAL" && tipo !== "ESPECIFICO")
    || !Array.isArray(diasTrabajo)
    || !esRegistroNube(generalValor)
    || !esRegistroNube(especificoValor)
  ) {
    return undefined;
  }

  const diasValidos = diasTrabajo.filter((dia: unknown): dia is number => typeof dia === "number");
  if (diasValidos.length !== diasTrabajo.length) return undefined;

  const { entrada, salida } = generalValor;
  if (typeof entrada !== "string" || typeof salida !== "string") return undefined;
  const especifico: HorarioSemanal["especifico"] = {};
  for (const [diaTexto, horarioValor] of Object.entries(especificoValor)) {
    const dia = Number(diaTexto);
    if (!Number.isInteger(dia) || !esRegistroNube(horarioValor)) return undefined;
    if (typeof horarioValor.entrada !== "string" || typeof horarioValor.salida !== "string") return undefined;
    especifico[dia] = { entrada: horarioValor.entrada, salida: horarioValor.salida };
  }

  return {
    tipo,
    diasTrabajo: diasValidos,
    general: { entrada, salida },
    especifico
  };
};

export function mapearMiembroNube(
  valor: unknown,
  obtenerPermisoFiados: (trabajadorId: string) => boolean | undefined,
): Trabajador | null {
  if (!esRegistroNube(valor)) return null;
  const { usuario_id, nombre, rol, pin_hash, activo, permisos, horario } = valor;
  if (
    typeof usuario_id !== "string"
    || typeof nombre !== "string"
    || (rol !== "DUENO" && rol !== "SUPERVISOR" && rol !== "TRABAJADOR")
    || (pin_hash !== null && typeof pin_hash !== "string")
    || typeof activo !== "boolean"
  ) {
    return null;
  }

  return {
    id: usuario_id,
    nombre,
    rol,
    pin: typeof pin_hash === "string" && pin_hash ? descifrarPin(pin_hash) : "DU1234",
    activo,
    ventasRealizadas: 0,
    ingresosGenerados: 0,
    permisos: {
      ...leerPermisosNube(permisos),
      permisoFiados: obtenerPermisoFiados(usuario_id) ?? false
    },
    horarioSemanal: leerHorarioNube(horario)
  };
}
