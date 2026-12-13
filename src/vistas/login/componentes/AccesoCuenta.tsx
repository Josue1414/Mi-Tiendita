// src/vistas/login/componentes/AccesoCuenta.tsx
import VistaRecuperacionPassword from "../../VistaRecuperacionPassword";
import type { EstadoVistaLogin } from "../useVistaLogin";
import FormularioCuentaAdmin from "./FormularioCuentaAdmin";
import SeleccionSucursal from "./SeleccionSucursal";

type Props = Pick<
  EstadoVistaLogin,
  | "seleccionandoSucursal"
  | "setSeleccionandoSucursal"
  | "errorSaaS"
  | "sucursalesDisponibles"
  | "procesarSeleccionSucursal"
  | "cargandoSaaS"
  | "modoRecuperacion"
  | "setModoRecuperacion"
  | "emailSaaS"
  | "setEmailSaaS"
  | "mensajeExito"
  | "setMensajeExito"
  | "manejarRecuperacion"
  | "modoOfflineInfo"
  | "passwordSaaS"
  | "setPasswordSaaS"
  | "manejarLoginSaaS"
  | "mostrarPassword"
  | "setMostrarPassword"
  | "setErrorSaaS"
>;

export default function AccesoCuenta(props: Props) {
  if (props.seleccionandoSucursal) {
    return (
      <SeleccionSucursal
        setSeleccionandoSucursal={props.setSeleccionandoSucursal}
        errorSaaS={props.errorSaaS}
        sucursalesDisponibles={props.sucursalesDisponibles}
        procesarSeleccionSucursal={props.procesarSeleccionSucursal}
        cargandoSaaS={props.cargandoSaaS}
      />
    );
  }

  if (props.modoRecuperacion) {
    return (
      <VistaRecuperacionPassword
        emailSaaS={props.emailSaaS}
        setEmailSaaS={props.setEmailSaaS}
        errorSaaS={props.errorSaaS}
        mensajeExito={props.mensajeExito}
        cargandoSaaS={props.cargandoSaaS}
        modoOfflineInfo={props.modoOfflineInfo}
        onRecuperar={props.manejarRecuperacion}
        onVolver={() => {
          props.setModoRecuperacion(false);
          props.setErrorSaaS("");
          props.setMensajeExito("");
        }}
      />
    );
  }

  return (
    <FormularioCuentaAdmin
      modoOfflineInfo={props.modoOfflineInfo}
      emailSaaS={props.emailSaaS}
      setEmailSaaS={props.setEmailSaaS}
      passwordSaaS={props.passwordSaaS}
      setPasswordSaaS={props.setPasswordSaaS}
      errorSaaS={props.errorSaaS}
      cargandoSaaS={props.cargandoSaaS}
      manejarLoginSaaS={props.manejarLoginSaaS}
      mostrarPassword={props.mostrarPassword}
      setMostrarPassword={props.setMostrarPassword}
      setModoRecuperacion={props.setModoRecuperacion}
      setErrorSaaS={props.setErrorSaaS}
    />
  );
}
