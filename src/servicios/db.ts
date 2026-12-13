// src/servicios/db.ts
import { openDB } from "idb";
import { crearIdentificadorUnico } from "../utilidades/identificador";

const DB_NOMBRE = "mitiendita_db";
const DB_VERSION = 5;
const obtenerTablaLocal = (tabla: string) => {
  const tiendaId = localStorage.getItem("tienda_id");
  return tiendaId ? `${tabla}__tienda_${encodeURIComponent(tiendaId).replace(/%/g, "_")}` : `${tabla}__local`;
};

const puedeGuardarCopiaLocal = () => {
  if (!window.apiLocal) return true;
  const tiendaId = localStorage.getItem("tienda_id");
  // CORRECCIÓN: Eliminamos la restricción de cerebro. Todos los dispositivos
  // deben poder guardar y leer su caché local para funcionar correctamente offline.
  return tiendaId !== null;
};

export interface PendienteSync {
  id: string;
  tabla: string;
  operacion: 'AGREGAR' | 'ACTUALIZAR' | 'ELIMINAR';
  payload: any;
  timestamp: number;
  actualizaStock?: boolean;
  soloLAN?: boolean;
}

// Define la interfaz de nuestro puente de Electron para TypeScript
declare global {
  interface Window {
    apiLocal?: {
      guardarDatos: (tabla: string, datos: any) => Promise<{ exito: boolean; error?: string }>;
      guardarImagenBruta: (nombreArchivo: string, base64Data: string) => Promise<{ exito: boolean; error?: string }>;
      leerDatos: (tabla: string) => Promise<any[]>;
      obtenerHardwareId: () => Promise<string>;
      validarSuscripcionOffline: () => Promise<{ activo: boolean; error?: string; fechaVencimiento?: string }>;
      sincronizarReloj: (fechaVencimiento: string) => Promise<{ exito: boolean; error?: string }>;
      imprimirSilencioso?: (html: string) => Promise<boolean>;
      iniciarServidorLAN: (tiendaId: string, deviceId: string) => Promise<{ activo: boolean; dispositivosConectados: number; ip: string }>;
      detenerServidorLAN: () => Promise<void>;
      obtenerEstadoLAN: () => Promise<{ activo: boolean; dispositivosConectados: number; ip: string }>;
      onEstadoLAN: (callback: (estado: { activo: boolean; dispositivosConectados: number; ip: string }) => void) => void;
      onSolicitudSnapshotLAN: (callback: (socketId: string) => void) => void;
      emitirSnapshotLAN: (socketId: string, snapshot: unknown) => Promise<void>;
      emitirAEsclavos: (data: unknown) => Promise<void>;
      onAccionDeEsclavo: (callback: (data: unknown) => void) => void;
      iniciarDescubrimientoLAN: () => Promise<void>;
      detenerDescubrimientoLAN: () => Promise<void>;
      onCerebroDetectado: (callback: (cerebro: { ip: string; puertoWeb: number; tiendaId: string; deviceId: string; plataforma: string }) => void) => () => void;
    };
  }
}

// Inicializamos IndexedDB como respaldo (para navegador)
const initDB = async () => {
  const tiendaId = localStorage.getItem("tienda_id");
  const nombreDB = tiendaId
    ? `${DB_NOMBRE}_${encodeURIComponent(tiendaId)}`
    : `${DB_NOMBRE}_local`;
  return openDB(nombreDB, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("trabajadores")) {
        db.createObjectStore("trabajadores", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("productos")) {
        db.createObjectStore("productos", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("categorias")) {
        db.createObjectStore("categorias", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("unidades_medida")) {
        db.createObjectStore("unidades_medida", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("ventas")) {
        db.createObjectStore("ventas", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("asistencias")) {
        db.createObjectStore("asistencias", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("configuracion")) {
        db.createObjectStore("configuracion", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("config_caja")) {
        db.createObjectStore("config_caja", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("pendientes_sync")) {
        db.createObjectStore("pendientes_sync", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("turnos_caja")) {
        db.createObjectStore("turnos_caja", { keyPath: "id" });
      }
    },
  });
};

export const guardarRegistro = async (tabla: string, dato: any) => {
  if (window.apiLocal) {
    if (!puedeGuardarCopiaLocal()) return;
    const tablaLocal = obtenerTablaLocal(tabla);
    const todosLosRegistros = await window.apiLocal.leerDatos(tablaLocal);
    const index = todosLosRegistros.findIndex((r: any) => r.id === dato.id);
    
    if (index >= 0) {
      todosLosRegistros[index] = dato;
    } else {
      todosLosRegistros.push(dato);
    }
    
    const resultado = await window.apiLocal.guardarDatos(tablaLocal, todosLosRegistros);
    if (!resultado.exito) {
      throw new Error(resultado.error || `No se pudo guardar la tabla local "${tabla}".`);
    }
    return;
  }

  const db = await initDB();
  await db.put(tabla, dato);
};

export const obtenerRegistros = async (tabla: string) => {
  if (window.apiLocal) {
    if (!puedeGuardarCopiaLocal()) return [];
    const datos = await window.apiLocal.leerDatos(obtenerTablaLocal(tabla));
    return datos;
  }

  const db = await initDB();
  return db.getAll(tabla);
};

export const eliminarRegistro = async (tabla: string, id: string) => {
  if (window.apiLocal) {
    if (!puedeGuardarCopiaLocal()) return;
    const tablaLocal = obtenerTablaLocal(tabla);
    const todosLosRegistros = await window.apiLocal.leerDatos(tablaLocal);
    const filtrados = todosLosRegistros.filter((r: any) => r.id !== id);
    await window.apiLocal.guardarDatos(tablaLocal, filtrados);
    return;
  }

  const db = await initDB();
  await db.delete(tabla, id);
};

// --- FUNCIONES PARA COLA DE SINCRONIZACIÓN OFFLINE ---

export const registrarPendienteSync = async (pendiente: Omit<PendienteSync, 'id' | 'timestamp'>) => {
  const registroCompleto: PendienteSync = {
    ...pendiente,
    id: crearIdentificadorUnico(),
    timestamp: Date.now()
  };
  await guardarRegistro("pendientes_sync", registroCompleto);
};

export const obtenerPendientesSync = async (): Promise<PendienteSync[]> => {
  const pendientes = await obtenerRegistros("pendientes_sync");
  // Ordenar del más antiguo al más reciente para procesarlos en orden cronológico
  return pendientes.sort((a: PendienteSync, b: PendienteSync) => a.timestamp - b.timestamp);
};

export const eliminarPendienteSync = async (id: string) => {
  await eliminarRegistro("pendientes_sync", id);
};