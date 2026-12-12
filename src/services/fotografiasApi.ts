import { File } from "expo-file-system";
import { ContextoFoto, Fotografia, FotoLocal } from "../types/fotografia";
import { comprobarLista, ErrorApi, solicitarApi } from "./api";

export async function obtenerFotografias(
  token: string,
  empresaId: number,
  contexto: ContextoFoto,
  signal?: AbortSignal
): Promise<Fotografia[]> {
  const datos = await solicitarApi<unknown>("api/fotografias", {
    token,
    signal,
    parametros:
      contexto.eventoId !== undefined
        ? { empresaId, eventoId: contexto.eventoId }
        : { empresaId, ejecucionTareaId: contexto.ejecucionTareaId },
  });
  return comprobarLista<Fotografia>(datos);
}

function coordenada(valor: number) {
  return String(Number(valor.toFixed(6)));
}

export async function subirFotografia(
  token: string,
  foto: FotoLocal
): Promise<Fotografia> {
  const formulario = new FormData();
  formulario.append("archivo", new File(foto.uri));
  if (foto.eventoId !== null) {
    formulario.append("eventoId", String(foto.eventoId));
  } else if (foto.ejecucionTareaId !== null) {
    formulario.append("ejecucionTareaId", String(foto.ejecucionTareaId));
  }
  formulario.append("fechaHoraToma", foto.fechaHoraToma);
  formulario.append("latitud", coordenada(foto.latitud));
  formulario.append("longitud", coordenada(foto.longitud));
  formulario.append("claveCliente", foto.claveCliente);

  const datos = await solicitarApi<unknown>("api/fotografias", {
    method: "POST",
    token,
    body: formulario,
    timeoutMs: 180000,
  });

  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    throw new ErrorApi(
      "La API devolvió una fotografía que no se pudo interpretar.",
      "respuesta"
    );
  }
  return datos as Fotografia;
}

export function motivoSinConfirmar(tipo: string) {
  if (tipo === "tiempo") return "la API tardó más de 3 minutos en responder";
  if (tipo === "red") return "no se pudo conectar con la API";
  return "la respuesta de la API no se pudo leer";
}
