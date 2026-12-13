// src/vistas/login/tipos.ts
export interface SucursalLogin {
  id: string;
  nombre: string;
  fecha_vencimiento: string;
  max_dispositivos: number;
  plan_id: string | null;
}

export interface PlanLogin {
  id: string;
  max_dispositivos: number;
  max_usuarios: number;
  permite_nube: boolean;
}

type Registro = Record<string, unknown>;

const esRegistro = (valor: unknown): valor is Registro =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

export function leerSucursalLogin(valor: unknown): SucursalLogin | null {
  if (!esRegistro(valor)) return null;
  const { id, nombre, fecha_vencimiento, max_dispositivos, plan_id } = valor;

  if (
    typeof id !== "string"
    || typeof nombre !== "string"
    || typeof fecha_vencimiento !== "string"
    || typeof max_dispositivos !== "number"
    || (plan_id !== null && typeof plan_id !== "string")
  ) {
    return null;
  }

  return { id, nombre, fecha_vencimiento, max_dispositivos, plan_id };
}

export function leerPlanLogin(valor: unknown): PlanLogin | null {
  if (!esRegistro(valor)) return null;
  const { id, max_dispositivos, max_usuarios, permite_nube } = valor;

  if (
    typeof id !== "string"
    || typeof max_dispositivos !== "number"
    || typeof max_usuarios !== "number"
    || typeof permite_nube !== "boolean"
  ) {
    return null;
  }

  return { id, max_dispositivos, max_usuarios, permite_nube };
}

export function extraerSucursalesLogin(miembros: unknown): SucursalLogin[] {
  if (!Array.isArray(miembros)) return [];

  const sucursales: SucursalLogin[] = [];
  for (const miembro of miembros as unknown[]) {
    if (!esRegistro(miembro)) continue;

    const tiendasRelacionadas = miembro.tiendas;
    const tiendas = Array.isArray(tiendasRelacionadas)
      ? tiendasRelacionadas as unknown[]
      : [tiendasRelacionadas];

    for (const tienda of tiendas) {
      const sucursal = leerSucursalLogin(tienda);
      if (sucursal) sucursales.push(sucursal);
    }
  }

  return sucursales;
}

export function obtenerMensajeError(error: unknown, mensajePredeterminado: string): string {
  if (error instanceof Error) return error.message;
  if (esRegistro(error) && typeof error.message === "string") return error.message;
  return mensajePredeterminado;
}
