import { CrearEvento, Evento, TipoEvento } from "../types/evento";
import { Tarea } from "../types/tarea";
import { comprobarLista, ErrorApi, solicitarApi } from "./api";

function comprobarEvento(datos: unknown): Evento {
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    throw new ErrorApi(
      "La API devolvió un evento que no se pudo interpretar.",
      "respuesta"
    );
  }
  return datos as Evento;
}

export async function obtenerTiposEvento(
  token: string,
  signal?: AbortSignal
): Promise<TipoEvento[]> {
  const datos = await solicitarApi<unknown>("api/tipos-evento", { token, signal });
  return comprobarLista<TipoEvento>(datos);
}

export async function crearEvento(
  token: string,
  dto: CrearEvento
): Promise<Evento> {
  const datos = await solicitarApi<unknown>("api/eventos", {
    method: "POST",
    token,
    body: dto,
  });
  return comprobarEvento(datos);
}

export async function obtenerEvento(
  token: string,
  id: number,
  signal?: AbortSignal
): Promise<Evento> {
  const datos = await solicitarApi<unknown>(`api/eventos/${id}`, { token, signal });
  return comprobarEvento(datos);
}

export async function obtenerTareasDeEvento(
  token: string,
  empresaId: number,
  eventoId: number,
  signal?: AbortSignal
): Promise<Tarea[]> {
  const datos = await solicitarApi<unknown>("api/tareas", {
    token,
    signal,
    parametros: { empresaId, eventoOrigenId: eventoId },
  });
  return comprobarLista<Tarea>(datos);
}

export async function obtenerEventos(
  token: string,
  empresaId: number,
  campaniaId: number,
  signal?: AbortSignal
): Promise<Evento[]> {
  const datos = await solicitarApi<unknown>("api/eventos", {
    token,
    signal,
    parametros: { empresaId, campaniaId },
  });
  return comprobarLista<Evento>(datos);
}
