import { Insumo, Maquinaria } from "../types/recursos";
import {
  CrearEjecucion,
  Ejecucion,
  EjecutorDisponible,
} from "../types/ejecucion";
import { comprobarLista, ErrorApi, solicitarApi } from "./api";

export async function obtenerEjecuciones(
  token: string,
  empresaId: number,
  tareaId: number,
  signal?: AbortSignal
): Promise<Ejecucion[]> {
  const datos = await solicitarApi<unknown>("api/ejecuciones", {
    token,
    signal,
    parametros: { empresaId, tareaId },
  });
  return comprobarLista<Ejecucion>(datos);
}

export async function obtenerEjecutoresDisponibles(
  token: string,
  tareaId: number,
  signal?: AbortSignal
): Promise<EjecutorDisponible[]> {
  const datos = await solicitarApi<unknown>(
    `api/tareas/${tareaId}/ejecutores-disponibles`,
    { token, signal }
  );
  return comprobarLista<EjecutorDisponible>(datos);
}

export async function obtenerInsumos(
  token: string,
  empresaId: number,
  signal?: AbortSignal
): Promise<Insumo[]> {
  const datos = await solicitarApi<unknown>("api/insumos", {
    token,
    signal,
    parametros: { empresaId },
  });
  return comprobarLista<Insumo>(datos);
}

export async function obtenerMaquinarias(
  token: string,
  empresaId: number,
  signal?: AbortSignal
): Promise<Maquinaria[]> {
  const datos = await solicitarApi<unknown>("api/maquinarias", {
    token,
    signal,
    parametros: { empresaId },
  });
  return comprobarLista<Maquinaria>(datos);
}

export async function crearEjecucion(
  token: string,
  dto: CrearEjecucion
): Promise<Ejecucion> {
  const datos = await solicitarApi<unknown>("api/ejecuciones", {
    method: "POST",
    token,
    body: dto,
  });

  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    throw new ErrorApi(
      "La API devolvió una jornada que no se pudo interpretar.",
      "respuesta"
    );
  }
  return datos as Ejecucion;
}
