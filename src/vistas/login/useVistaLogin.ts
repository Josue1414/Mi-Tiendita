// src/vistas/login/useVistaLogin.ts
import React, { useState, useEffect } from "react";
import { useEstadoTrabajadores, type Trabajador } from "../../estado/estadoTrabajadores";
import { useEstadoConfiguracion } from "../../estado/estadoConfiguracion";
import { useEstadoAsistencias } from "../../estado/estadoAsistencias";
import { useEstadoInventario } from "../../estado/estadoInventario";
import { useEstadoVentas } from "../../estado/estadoVentas";
import { restaurarPlanCacheado, useEstadoPlan } from "../../estado/estadoPlan";
import { supabase, registrarDispositivoActual, establecerTiendaIdActual } from "../../servicios/supabase";
import {
  extraerSucursalesLogin,
  leerPlanLogin,
  leerSucursalLogin,
  obtenerMensajeError,
  type SucursalLogin,
} from "./tipos";

const CLAVE_EMAIL_SAAS = "mi_tienda_remember_email";
const MOSTRAR_RECORDATORIO_HOY = true;
let sesionPreviaValidada = false;
const evaluarEstadoSuscripcion = (fechaString: string | null) => {
  if (!fechaString) return "VENCIDO";
  const partes = fechaString.split('T')[0].split('-');
  if (partes.length !== 3) return "VIGENTE"; 
  
  const [year, month, day] = partes.map(Number);
  const vencimiento = new Date(year, month - 1, day);
  
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  if (hoy.getTime() > vencimiento.getTime()) return "VENCIDO";
  if (hoy.getTime() === vencimiento.getTime()) return "HOY";
  return "VIGENTE";
};
export function useVistaLogin() {
  const parametrosLAN = new URLSearchParams(window.location.search);
  const esAccesoLAN = parametrosLAN.has("lanHost")
    || (window.location.protocol === "http:" && ["4000", "4001"].includes(window.location.port));
  const { trabajadores, iniciarSesion, cargarTrabajadores } = useEstadoTrabajadores();
  const { nombreTienda, cargarConfiguracion } = useEstadoConfiguracion();
  const { registrarEntrada, cargarAsistencias } = useEstadoAsistencias();
  const { cargarProductos } = useEstadoInventario();
  const { cargarVentas } = useEstadoVentas();
  
  const planActivo = useEstadoPlan((estado) => estado.planActivo);
  
  const cuentaLocalVigente = Boolean(localStorage.getItem("tienda_id"))
    && evaluarEstadoSuscripcion(localStorage.getItem("fecha_vencimiento_cache")) !== "VENCIDO";
  const [cuentaSaaSLogueada, setCuentaSaaSLogueada] = useState(esAccesoLAN || cuentaLocalVigente);
  const [emailSaaS, setEmailSaaS] = useState("");
  const [passwordSaaS, setPasswordSaaS] = useState("");
  const [cargandoSaaS, setCargandoSaaS] = useState(false);
  const [errorSaaS, setErrorSaaS] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");
  const [modoOfflineInfo, setModoOfflineInfo] = useState(esAccesoLAN);
  const [mostrarPassword, setMostrarPassword] = useState(false); 
  const [modoRecuperacion, setModoRecuperacion] = useState(false);

  const [modoActualizarPassword, setModoActualizarPassword] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [mostrarNuevaPassword, setMostrarNuevaPassword] = useState(false);
  const [mostrarConfirmarPassword, setMostrarConfirmarPassword] = useState(false);

  const [avisoSuscripcion, setAvisoSuscripcion] = useState<{ titulo: string; mensaje: string; tipo: "bloqueo" | "advertencia" } | null>(null);
  const [avisoRecordatorio, setAvisoRecordatorio] = useState<{ titulo: string; mensaje: string } | null>(null);
  const [loginPendiente, setLoginPendiente] = useState<{ id: string, pin: string } | null>(null);

  const [nombrePC, setNombrePC] = useState(localStorage.getItem("nombre_dispositivo_local") || "");
  const [seleccionandoSucursal, setSeleccionandoSucursal] = useState(false);
  const [sucursalesDisponibles, setSucursalesDisponibles] = useState<SucursalLogin[]>([]);

  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<Trabajador | null>(null);
  const [pinIngresado, setPinIngresado] = useState("");
  const [errorMensaje, setErrorMensaje] = useState("");
  const [mostrarPin, setMostrarPin] = useState(false); 

  const usuariosActivos = trabajadores.filter(t => t.activo);
  const cumpleLongitudPassword = nuevaPassword.length >= 8;
  const cumpleMayusculaPassword = /[A-Z]/.test(nuevaPassword);
  const cumpleCaracterEspecialPassword = /[^A-Za-z0-9]/.test(nuevaPassword);
  const contrasenasCoinciden = confirmarPassword.length > 0 && nuevaPassword === confirmarPassword;
  const criterioPasswordClass = (cumple: boolean) =>
    cumple ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500";

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setModoRecuperacion(false);
        setModoActualizarPassword(true);
        setNuevaPassword("");
        setConfirmarPassword("");
        setMostrarNuevaPassword(false);
        setMostrarConfirmarPassword(false);
        setErrorSaaS("");
        setMensajeExito("");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (sesionPreviaValidada) return;
    sesionPreviaValidada = true;

    const cargarDatosIniciales = async () => {
      await Promise.all([
        useEstadoConfiguracion.getState().cargarConfiguracion(),
        useEstadoTrabajadores.getState().cargarTrabajadores(),
        useEstadoInventario.getState().cargarProductos(),
        useEstadoVentas.getState().cargarVentas(),
        useEstadoAsistencias.getState().cargarAsistencias()
      ]);
    };

    const validarSesionPrevia = async () => {
      if (esAccesoLAN) {
        setModoOfflineInfo(true);
        await cargarDatosIniciales();
        setCuentaSaaSLogueada(true);
        return;
      }

      if (window.apiLocal && !navigator.onLine) {
        setModoOfflineInfo(true);
        const validacion = await window.apiLocal.validarSuscripcionOffline();
        if (validacion.activo) {
          restaurarPlanCacheado(validacion.fechaVencimiento || null);
          await cargarDatosIniciales();
          setCuentaSaaSLogueada(true);
        } else {
          setCuentaSaaSLogueada(false);
          setAvisoSuscripcion({ 
            titulo: "Servicio Suspendido", 
            mensaje: "Tu periodo de suscripción ha finalizado. Por favor, realiza tu pago y recuerda mantener este equipo conectado a internet para que el sistema valide tu abono y restablezca el acceso.", 
            tipo: "bloqueo" 
          });
        }
        return;
      }

      if (!window.apiLocal && !navigator.onLine) {
        setModoOfflineInfo(true);
        const fechaLocal = localStorage.getItem('fecha_vencimiento_cache');
        const estado = evaluarEstadoSuscripcion(fechaLocal);
        
        if (estado === "VENCIDO") {
          setCuentaSaaSLogueada(false);
          setAvisoSuscripcion({ 
            titulo: "Servicio Suspendido", 
            mensaje: "Tu periodo de suscripción ha finalizado. Por favor, realiza tu pago y recuerda mantener este equipo conectado a internet para que el sistema valide tu abono y restablezca el acceso.", 
            tipo: "bloqueo" 
          });
          return;
        }
        
        if (fechaLocal) {
          restaurarPlanCacheado(fechaLocal);
          await cargarDatosIniciales();
          setCuentaSaaSLogueada(true);
        }
        return;
      }

      if (navigator.onLine) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const tiendaId = localStorage.getItem("tienda_id");
          if (tiendaId) {
            const { data: tiendaData, error } = await supabase.from('tiendas').select('id, nombre, max_dispositivos, fecha_vencimiento, plan_id').eq('id', tiendaId).single();
            const tienda = leerSucursalLogin(tiendaData);
            
            if (tienda && !error) {
              localStorage.setItem('fecha_vencimiento_cache', tienda.fecha_vencimiento);
              const estado = evaluarEstadoSuscripcion(tienda.fecha_vencimiento);

              if (estado === "VENCIDO") {
                await supabase.auth.signOut();
                localStorage.removeItem("tienda_id");
                setAvisoSuscripcion({ 
                  titulo: "Servicio Suspendido", 
                  mensaje: "Tu periodo de suscripción ha finalizado. Por favor, realiza tu pago y asegúrate de mantener tu dispositivo conectado a internet para que el sistema lo valide y restablezca el acceso a tu negocio.", 
                  tipo: "bloqueo" 
                });
                return; 
              }

              const planId = tienda.plan_id || 'ESTANDAR';
              const { data: planResult } = await supabase.from('planes').select('*').eq('id', planId).single();
              const plan = leerPlanLogin(planResult);
              if (plan) {
                useEstadoPlan.getState().cargarPlan(plan.id, plan.max_dispositivos, plan.max_usuarios, plan.permite_nube, tienda.fecha_vencimiento);
              }
              const registro = await registrarDispositivoActual(tienda);
              setNombrePC(registro.dispositivo.nombre_dispositivo);
              
              await cargarDatosIniciales();
              setCuentaSaaSLogueada(true);
            } else if (error) {
              const fechaLocal = localStorage.getItem("fecha_vencimiento_cache");
              if (evaluarEstadoSuscripcion(fechaLocal) === "VENCIDO") {
                setCuentaSaaSLogueada(false);
                setAvisoSuscripcion({
                  titulo: "Servicio Suspendido",
                  mensaje: "No se pudo validar la suscripción y la última fecha guardada indica que ya venció. Conéctate a internet para validar tu pago y restablecer el acceso.",
                  tipo: "bloqueo"
                });
              } else if (fechaLocal) {
                // Fallback: error temporal de red o de Supabase, pero la suscripción local sigue vigente
                restaurarPlanCacheado(fechaLocal);
                await cargarDatosIniciales();
                setCuentaSaaSLogueada(true);
              }
            }
          }
        }
      }
    };

    void validarSesionPrevia();
  }, [esAccesoLAN]);

  const procesarSeleccionSucursal = async (tienda: SucursalLogin) => {
    setCargandoSaaS(true);
    setErrorSaaS("");

    try {
      localStorage.setItem('fecha_vencimiento_cache', tienda.fecha_vencimiento);
      const estado = evaluarEstadoSuscripcion(tienda.fecha_vencimiento);
      
      if (estado === "VENCIDO") {
        setAvisoSuscripcion({ 
          titulo: "Servicio Suspendido", 
          mensaje: "Tu periodo de suscripción ha finalizado. Por favor, realiza tu pago y asegúrate de mantener tu equipo conectado a internet para que el sistema lo valide y te permita el acceso.", 
          tipo: "bloqueo" 
        });
        setCargandoSaaS(false);
        return;
      }

      const tiendaAnterior = localStorage.getItem("tienda_id");
      if (tiendaAnterior && tiendaAnterior !== tienda.id) {
        establecerTiendaIdActual(tienda.id);
        window.location.reload(); 
        return;
      }

      const planId = tienda.plan_id || 'ESTANDAR';
      const { data: planResult } = await supabase.from('planes').select('*').eq('id', planId).single();
      const plan = leerPlanLogin(planResult);

      if (plan) {
        useEstadoPlan.getState().cargarPlan(plan.id, plan.max_dispositivos, plan.max_usuarios, plan.permite_nube, tienda.fecha_vencimiento);
      }

      const registroDispositivo = await registrarDispositivoActual({
        id: tienda.id,
        max_dispositivos: plan?.max_dispositivos || tienda.max_dispositivos,
        nombre: tienda.nombre
      });
      setNombrePC(registroDispositivo.dispositivo.nombre_dispositivo);

      if (window.apiLocal) await window.apiLocal.sincronizarReloj(tienda.fecha_vencimiento);

      establecerTiendaIdActual(tienda.id);

      await Promise.all([cargarConfiguracion(), cargarTrabajadores(), cargarProductos(), cargarVentas(), cargarAsistencias()]);

      setSeleccionandoSucursal(false);
      setCuentaSaaSLogueada(true);

    } catch (err: unknown) {
      setErrorSaaS(obtenerMensajeError(err, "No se pudo seleccionar la sucursal."));
      if (sucursalesDisponibles.length <= 1) await supabase.auth.signOut();
    } finally {
      setCargandoSaaS(false);
    }
  };

  const manejarLoginSaaS = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    
    if (!emailSaaS || !passwordSaaS) {
      setErrorSaaS("Por favor, ingresa tu correo y contraseña.");
      return;
    }

    setCargandoSaaS(true);
    setErrorSaaS("");
    setMensajeExito("");

    try {
      if (!navigator.onLine) throw new Error("No hay conexión a internet para validar tu cuenta.");

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: emailSaaS, password: passwordSaaS });
      if (authError) throw authError;

      localStorage.setItem(CLAVE_EMAIL_SAAS, emailSaaS);

      const { data: miembrosData, error: miembroError } = await supabase
        .from('miembros_tienda')
        .select('tiendas(id, nombre, fecha_vencimiento, max_dispositivos, plan_id)')
        .eq('usuario_id', authData.user?.id)
        .eq('activo', true);

      const tiendas = extraerSucursalesLogin(miembrosData);
      if (miembroError || tiendas.length === 0) {
        throw new Error("No tienes ninguna tienda vinculada o tu acceso fue revocado.");
      }

      const tiendasUnicas = Array.from(new Map(tiendas.map(t => [t.id, t])).values());

      if (tiendasUnicas.length === 1) {
        await procesarSeleccionSucursal(tiendasUnicas[0]);
      } else {
        setSucursalesDisponibles(tiendasUnicas);
        setSeleccionandoSucursal(true);
        setCargandoSaaS(false);
      }
    } catch (err: unknown) {
      const mensaje = obtenerMensajeError(err, "No se pudo iniciar sesión.");
      setErrorSaaS(mensaje === "Invalid login credentials" ? "Correo o contraseña incorrectos." : mensaje);
      await supabase.auth.signOut();
      setCargandoSaaS(false);
    }
  };

  const manejarRecuperacion = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    setCargandoSaaS(true);
    setErrorSaaS("");
    setMensajeExito("");

    try {
      if (!navigator.onLine) throw new Error("No hay conexión a internet para esta acción.");
      const { error } = await supabase.auth.resetPasswordForEmail(emailSaaS);
      if (error) throw error;
      
      setMensajeExito("Se ha enviado un correo con las instrucciones para recuperar tu contraseña.");
      setTimeout(() => setModoRecuperacion(false), 4000);
    } catch (err: unknown) {
      setErrorSaaS(obtenerMensajeError(err, "No se pudo enviar el correo de recuperación."));
    } finally {
      setCargandoSaaS(false);
    }
  };

  const manejarActualizarPassword = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    if (nuevaPassword.length < 8 || !/[A-Z]/.test(nuevaPassword) || !/[^A-Za-z0-9]/.test(nuevaPassword)) {
      setErrorSaaS("La contraseña debe cumplir todos los criterios de seguridad.");
      return;
    }
    if (nuevaPassword !== confirmarPassword) {
      setErrorSaaS("Las contraseñas no coinciden.");
      return;
    }

    setCargandoSaaS(true);
    setErrorSaaS("");

    try {
      const { error } = await supabase.auth.updateUser({
        password: nuevaPassword
      });
      if (error) throw error;

      setMensajeExito("¡Contraseña actualizada con éxito! Ingresando...");
      setTimeout(() => {
        setModoActualizarPassword(false);
        setNuevaPassword("");
        setConfirmarPassword("");
        setMensajeExito("");
        setCargandoSaaS(false);
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error("Error al actualizar la contraseña:", error);
      setErrorSaaS(error instanceof Error ? error.message : "No se pudo actualizar la contraseña.");
      setCargandoSaaS(false);
    }
  };

  const ejecutarLogin = async (id: string, pin: string) => {
    const exito = iniciarSesion(id, pin);
    if (!exito) {
      setErrorMensaje("PIN incorrecto. Inténtalo de nuevo.");
      setPinIngresado("");
      setTimeout(() => setErrorMensaje(""), 2000);
    } else {
      await registrarEntrada(id);
    }
  };

  const manejarEnvioPin = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    if (!usuarioSeleccionado) return;

    if (!pinIngresado || pinIngresado.length < 4) {
      setErrorMensaje("El PIN debe tener al menos 4 caracteres.");
      setPinIngresado("");
      setTimeout(() => setErrorMensaje(""), 2000);
      return;
    }

    const diaHoy = new Date().getDay();
    const diasTrabajo = usuarioSeleccionado.horarioSemanal?.diasTrabajo || [1, 2, 3, 4, 5];
    
    if (usuarioSeleccionado.rol === "TRABAJADOR" && !diasTrabajo.includes(diaHoy)) {
      setErrorMensaje("Hoy es tu día de descanso. Acceso denegado.");
      setPinIngresado("");
      setTimeout(() => setErrorMensaje(""), 4000);
      return;
    }

    const fechaGuardada = useEstadoPlan.getState().fechaVencimiento || localStorage.getItem('fecha_vencimiento_cache');
    const estadoSuscripcion = evaluarEstadoSuscripcion(fechaGuardada);

    if (MOSTRAR_RECORDATORIO_HOY && estadoSuscripcion === "HOY" && (usuarioSeleccionado.rol === "DUENO" || usuarioSeleccionado.rol === "SUPERVISOR")) {
      setAvisoRecordatorio({ 
        titulo: "Tu fecha de corte es hoy", 
        mensaje: "Recuerda que tu periodo de suscripción vence hoy. Tienes servicio normal durante todo el día, pero te sugerimos realizar tu abono para evitar interrupciones mañana.\n\nSi ya realizaste el pago, haz caso omiso de este mensaje, pero recuerda mantener esta computadora conectada a internet en estos días para que el sistema valide el pago y restablezca tu suscripción automáticamente." 
      });
      setLoginPendiente({ id: usuarioSeleccionado.id, pin: pinIngresado });
      return; 
    }

    await ejecutarLogin(usuarioSeleccionado.id, pinIngresado);
  };

  const confirmarRecordatorio = async () => {
    setAvisoRecordatorio(null);
    if (loginPendiente) {
      await ejecutarLogin(loginPendiente.id, loginPendiente.pin);
      setLoginPendiente(null);
    }
  };

  const manejarRegresoPIN = () => {
    setUsuarioSeleccionado(null);
    setPinIngresado("");
    setErrorMensaje("");
    setMostrarPin(false);
  };

  const manejarRegresoCuenta = async () => {
    if (!navigator.onLine) {
      setErrorSaaS("No puedes desvincular el equipo de tu cuenta sin conexión a internet.");
      alert("Por seguridad, necesitas conexión a internet para desvincular este equipo.");
      return;
    }
    await supabase.auth.signOut();
    localStorage.removeItem("tienda_id");
    localStorage.removeItem("fecha_vencimiento_cache");
    localStorage.removeItem("plan_activo");
    localStorage.removeItem("plan_permite_nube");
    localStorage.removeItem("plan_max_dispositivos");
    localStorage.removeItem("plan_max_usuarios");
    setCuentaSaaSLogueada(false);
    sesionPreviaValidada = false;
    window.location.reload(); 
  };

  return {
    avisoSuscripcion, setAvisoSuscripcion, avisoRecordatorio, nombrePC,
    cuentaSaaSLogueada, nombreTienda, planActivo, modoActualizarPassword,
    nuevaPassword, setNuevaPassword, confirmarPassword, setConfirmarPassword,
    mostrarNuevaPassword, setMostrarNuevaPassword, mostrarConfirmarPassword, setMostrarConfirmarPassword,
    cargandoSaaS, errorSaaS, mensajeExito, cumpleLongitudPassword,
    cumpleMayusculaPassword, cumpleCaracterEspecialPassword, contrasenasCoinciden,
    criterioPasswordClass, seleccionandoSucursal, setSeleccionandoSucursal,
    sucursalesDisponibles, procesarSeleccionSucursal, modoRecuperacion,
    setModoRecuperacion,     emailSaaS, setEmailSaaS, passwordSaaS, setPasswordSaaS,
    setErrorSaaS, setMensajeExito, setErrorMensaje, manejarRecuperacion,
    modoOfflineInfo, manejarLoginSaaS, mostrarPassword, setMostrarPassword,
    usuariosActivos, manejarRegresoCuenta, usuarioSeleccionado,
    setUsuarioSeleccionado, manejarRegresoPIN, mostrarPin, setMostrarPin,
    pinIngresado, setPinIngresado, errorMensaje, manejarEnvioPin,
    confirmarRecordatorio, manejarActualizarPassword
  };
}

export type EstadoVistaLogin = ReturnType<typeof useVistaLogin>;