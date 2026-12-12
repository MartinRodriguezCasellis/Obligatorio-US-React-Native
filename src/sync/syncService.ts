import {
  borrarFotoLocal,
  listarFotosLocales,
  marcarFotoIncierta,
} from "../device/archivosFotos";
import { ErrorApi } from "../services/api";
import { crearEjecucion } from "../services/ejecucionesApi";
import { crearEvento } from "../services/eventosApi";
import { subirFotografia } from "../services/fotografiasApi";
import { sinConexion } from "../storage/cache";
import {
  borrarPendiente,
  contarPendientes,
  listarPendientes,
  marcarError,
} from "../storage/pendientes";

export type ResultadoSincronizacion = {
  enviados: number;
  mensaje: string | null;
  sesionVencida: boolean;
};

let enCurso = false;

function textoError(error: unknown) {
  if (error instanceof ErrorApi) {
    const detalles = Object.values(error.errores).flat();
    return detalles.length > 0 ? detalles.join(" ") : error.message;
  }
  return "No se pudo enviar.";
}

export async function sincronizarPendientes(
  token: string,
  usuarioId: number
): Promise<ResultadoSincronizacion> {
  if (enCurso) {
    return { enviados: 0, mensaje: "Ya se está sincronizando.", sesionVencida: false };
  }
  enCurso = true;
  let enviados = 0;

  function frenar(error: unknown, descripcion: string): ResultadoSincronizacion {
    if (error instanceof ErrorApi && error.status === 401) {
      return { enviados, mensaje: "La sesión venció. Ingresá nuevamente.", sesionVencida: true };
    }
    if (sinConexion(error)) {
      return {
        enviados,
        mensaje: `${descripcion}: no se pudo conectar con la API. Los pendientes siguen guardados en el teléfono.`,
        sesionVencida: false,
      };
    }
    return {
      enviados,
      mensaje: `${descripcion}: ${textoError(error)}`,
      sesionVencida: false,
    };
  }

  try {
    for (const pendiente of await listarPendientes(usuarioId)) {
      try {
        if (pendiente.tipo === "evento") {
          await crearEvento(token, pendiente.payload);
        } else {
          await crearEjecucion(token, pendiente.payload);
        }
        await borrarPendiente(pendiente.id);
        enviados += 1;
      } catch (error) {
        if (error instanceof ErrorApi && error.tipo === "http" && error.status !== 401) {
          await marcarError(pendiente.id, textoError(error));
        }
        return frenar(error, pendiente.descripcion);
      }
    }

    const fotos = listarFotosLocales().filter((foto) => foto.usuarioId === usuarioId);
    for (const foto of fotos) {
      try {
        await subirFotografia(token, foto);
        borrarFotoLocal(foto);
        enviados += 1;
      } catch (error) {
        if (error instanceof ErrorApi && error.tipo === "respuesta") {
          marcarFotoIncierta(foto);
        }
        return frenar(error, "Foto");
      }
    }

    return { enviados, mensaje: null, sesionVencida: false };
  } finally {
    enCurso = false;
  }
}

export async function contarTodoPendiente(usuarioId: number) {
  const fotos = listarFotosLocales().filter((foto) => foto.usuarioId === usuarioId);
  return (await contarPendientes(usuarioId)) + fotos.length;
}
