import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { ErrorApi } from "../services/api";
import { loginApi, meApi } from "../services/authApi";
import {
  borrarSesion,
  guardarSesion,
  leerSesion,
} from "../services/sesionSegura";
import {
  EmpresaAccesible,
  LoginDto,
  MiAcceso,
  SesionGuardada,
} from "../types/auth";
import { cargarUrlGuardada, obtenerUrlApi } from "../utils/configuracion";

type AuthContextType = {
  acceso: MiAcceso | null;
  empresaActual: EmpresaAccesible | null;
  token: string | null;
  autenticada: boolean;
  verificando: boolean;
  ocupada: boolean;
  aviso: string | null;
  iniciarSesion: (dto: LoginDto) => Promise<void>;
  restaurarSesion: () => Promise<void>;
  seleccionarEmpresa: (empresaId: number) => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

function estaVencida(venceEnUtc: string) {
  return Date.parse(venceEnUtc) <= Date.now();
}

function empresaInicial(
  perfil: MiAcceso,
  empresaGuardada: number | null
): number | null {
  const sigueDisponible = perfil.empresas.find(
    (empresa) => empresa.empresaId === empresaGuardada
  );

  if (sigueDisponible) return sigueDisponible.empresaId;
  if (perfil.empresas.length === 1) return perfil.empresas[0].empresaId;
  return null;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [sesion, setSesion] = useState<SesionGuardada | null>(null);
  const [acceso, setAcceso] = useState<MiAcceso | null>(null);
  const [verificando, setVerificando] = useState(true);
  const [ocupada, setOcupada] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const revision = useRef(0);
  const controlador = useRef<AbortController | null>(null);
  const sesionActual = useRef<SesionGuardada | null>(null);
  const trabajando = useRef(false);

  const cancelarSolicitud = useCallback(() => {
    revision.current += 1;
    trabajando.current = false;
    controlador.current?.abort();
  }, []);

  const comenzarSolicitud = useCallback(() => {
    controlador.current?.abort();
    controlador.current = new AbortController();
    trabajando.current = true;
    revision.current += 1;

    return { numero: revision.current, signal: controlador.current.signal };
  }, []);

  const confirmarSesion = useCallback(
    (nueva: SesionGuardada, perfil: MiAcceso) => {
      sesionActual.current = nueva;
      setSesion(nueva);
      setAcceso(perfil);
    },
    []
  );

  const limpiarSesionEnPantalla = useCallback(() => {
    sesionActual.current = null;
    setSesion(null);
    setAcceso(null);
  }, []);

  const salir = useCallback(
    async (mensaje: string) => {
      revision.current += 1;
      const numero = revision.current;
      controlador.current?.abort();
      trabajando.current = false;

      limpiarSesionEnPantalla();
      setVerificando(false);
      setOcupada(false);
      setAviso(mensaje);

      try {
        await borrarSesion();
      } catch {
        if (numero === revision.current) {
          setAviso(
            "La sesión se cerró en esta pantalla, pero no se pudo limpiar el almacenamiento seguro. Volvé a intentar salir."
          );
        }
      }
    },
    [limpiarSesionEnPantalla]
  );

  const restaurarSesion = useCallback(async () => {
    if (trabajando.current) return;

    const { numero, signal } = comenzarSolicitud();
    setVerificando(true);

    try {
      await cargarUrlGuardada();
      const guardada = await leerSesion();
      if (numero !== revision.current) return;

      if (!guardada) {
        limpiarSesionEnPantalla();
        return;
      }

      if (guardada.urlApi !== obtenerUrlApi()) {
        await salir("Cambió el servidor de SIGA. Ingresá nuevamente.");
        return;
      }

      if (estaVencida(guardada.venceEnUtc)) {
        await salir("La sesión venció. Ingresá nuevamente.");
        return;
      }

      const perfil = await meApi(guardada.token, signal);
      if (numero !== revision.current) return;

      if (
        perfil.usuario.id !== guardada.usuarioId ||
        estaVencida(guardada.venceEnUtc)
      ) {
        await salir(
          "No se pudo confirmar la identidad de la sesión. Ingresá nuevamente."
        );
        return;
      }

      const confirmada: SesionGuardada = {
        ...guardada,
        empresaId: empresaInicial(perfil, guardada.empresaId),
      };

      await guardarSesion(confirmada);
      if (numero !== revision.current) return;

      confirmarSesion(confirmada, perfil);
      setAviso(null);
    } catch (error) {
      if (numero !== revision.current) return;

      if (error instanceof ErrorApi && error.status === 401) {
        await salir("La sesión ya no es válida. Ingresá nuevamente.");
        return;
      }

      limpiarSesionEnPantalla();
      setAviso(
        error instanceof ErrorApi
          ? error.message
          : "No se pudo restaurar la sesión. Revisá la configuración y el almacenamiento seguro."
      );
    } finally {
      if (numero === revision.current) {
        trabajando.current = false;
        setVerificando(false);
      }
    }
  }, [comenzarSolicitud, confirmarSesion, limpiarSesionEnPantalla, salir]);

  const iniciarSesion = useCallback(
    async (dto: LoginDto) => {
      if (trabajando.current) {
        throw new Error("Ya hay una solicitud de acceso en curso.");
      }

      const { numero, signal } = comenzarSolicitud();
      setOcupada(true);
      setAviso(null);

      try {
        const urlApi = obtenerUrlApi();

        const login = await loginApi(dto, signal);
        if (numero !== revision.current) return;

        const perfil = await meApi(login.token, signal);
        if (numero !== revision.current) return;

        if (
          perfil.usuario.id !== login.usuario.id ||
          estaVencida(login.venceEnUtc)
        ) {
          throw new ErrorApi(
            "No se pudo confirmar la identidad de la sesión.",
            "respuesta"
          );
        }

        const nueva: SesionGuardada = {
          token: login.token,
          venceEnUtc: login.venceEnUtc,
          usuarioId: perfil.usuario.id,
          empresaId: empresaInicial(perfil, null),
          urlApi,
        };

        await guardarSesion(nueva);
        if (numero !== revision.current) return;

        confirmarSesion(nueva, perfil);
      } catch (error) {
        if (numero !== revision.current) return;
        if (error instanceof ErrorApi) throw error;

        throw new Error(
          "No se pudo guardar la sesión de forma segura. Revisá la configuración y volvé a intentar."
        );
      } finally {
        if (numero === revision.current) {
          trabajando.current = false;
          setOcupada(false);
        }
      }
    },
    [comenzarSolicitud, confirmarSesion]
  );

  const seleccionarEmpresa = useCallback(
    async (empresaId: number) => {
      const guardada = sesionActual.current;
      const empresaValida = acceso?.empresas.some(
        (empresa) => empresa.empresaId === empresaId
      );

      if (!guardada || trabajando.current || !empresaValida) {
        throw new Error("La empresa no está disponible en esta sesión.");
      }

      if (estaVencida(guardada.venceEnUtc)) {
        await salir("La sesión venció. Ingresá nuevamente.");
        return;
      }

      const numero = revision.current;
      const elegida: SesionGuardada = { ...guardada, empresaId };
      sesionActual.current = elegida;
      setSesion(elegida);

      try {
        await guardarSesion(elegida);
      } catch {
        if (numero === revision.current) {
          setAviso(
            "La empresa se seleccionó, pero no se pudo conservar la preferencia al reiniciar."
          );
        }
      }
    },
    [acceso, salir]
  );

  useEffect(() => {
    let montado = true;

    void Promise.resolve().then(() => {
      if (montado) void restaurarSesion();
    });

    return () => {
      montado = false;
      cancelarSolicitud();
    };
  }, [restaurarSesion, cancelarSolicitud]);

  useEffect(() => {
    if (!sesion) return;

    const milisegundos = Math.max(0, Date.parse(sesion.venceEnUtc) - Date.now());
    const timer = setTimeout(() => {
      void salir("La sesión venció. Ingresá nuevamente.");
    }, milisegundos);

    return () => clearTimeout(timer);
  }, [sesion, salir]);

  useEffect(() => {
    let estadoAnterior = AppState.currentState;

    const suscripcion = AppState.addEventListener("change", (estado) => {
      const volvioAlFrente = estado === "active" && estadoAnterior !== "active";
      if (volvioAlFrente && sesionActual.current) void restaurarSesion();
      estadoAnterior = estado;
    });

    return () => suscripcion.remove();
  }, [restaurarSesion]);

  const cerrarSesion = useCallback(() => salir("Sesión cerrada."), [salir]);

  const empresaActual =
    acceso?.empresas.find((empresa) => empresa.empresaId === sesion?.empresaId) ??
    null;

  return (
    <AuthContext.Provider
      value={{
        acceso,
        empresaActual,
        token: sesion?.token ?? null,
        autenticada: Boolean(sesion && acceso),
        verificando,
        ocupada,
        aviso,
        iniciarSesion,
        restaurarSesion,
        seleccionarEmpresa,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth debe usarse dentro de AuthProvider.");
  }

  return contexto;
}
