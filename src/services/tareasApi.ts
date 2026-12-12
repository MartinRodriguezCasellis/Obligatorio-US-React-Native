import { Contratista, TareaInsumo, TareaMaquinaria } from "../types/recursos";
import { Tarea, TipoTarea } from "../types/tarea";
import { comprobarLista, ErrorApi, solicitarApi } from "./api";

export async function obtenerTareas(
  token: string,
  empresaId: number,
  campaniaId: number,
  signal?: AbortSignal
): Promise<Tarea[]> {
  const datos = await solicitarApi<unknown>("api/tareas", {
    token,
    signal,
    parametros: { empresaId, campaniaId },
  });
  return comprobarLista<Tarea>(datos);
}

export async function obtenerTiposTarea(
  token: string,
  signal?: AbortSignal
): Promise<TipoTarea[]> {
  const datos = await solicitarApi<unknown>("api/tipos-tarea", { token, signal });
  return comprobarLista<TipoTarea>(datos);
}

export async function obtenerTarea(
  token: string,
  id: number,
  signal?: AbortSignal
): Promise<Tarea> {
  const datos = await solicitarApi<unknown>(`api/tareas/${id}`, { token, signal });

  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    throw new ErrorApi(
      "La API devolvió una tarea que no se pudo interpretar.",
      "respuesta"
    );
  }
  return datos as Tarea;
}

export async function obtenerInsumosTarea(
  token: string,
  tareaId: number,
  signal?: AbortSignal
): Promise<TareaInsumo[]> {
  const datos = await solicitarApi<unknown>(`api/tareas/${tareaId}/insumos`, {
    token,
    signal,
  });
  return comprobarLista<TareaInsumo>(datos);
}

export async function obtenerMaquinariasTarea(
  token: string,
  tareaId: number,
  signal?: AbortSignal
): Promise<TareaMaquinaria[]> {
  const datos = await solicitarApi<unknown>(`api/tareas/${tareaId}/maquinarias`, {
    token,
    signal,
  });
  return comprobarLista<TareaMaquinaria>(datos);
}

export async function obtenerContratistas(
  token: string,
  empresaId: number,
  signal?: AbortSignal
): Promise<Contratista[]> {
  const datos = await solicitarApi<unknown>("api/contratistas", {
    token,
    signal,
    parametros: { empresaId },
  });
  return comprobarLista<Contratista>(datos);
}
