import {
  Campania,
  Cultivo,
  Establecimiento,
  Potrero,
} from "../types/contexto";
import { comprobarLista, solicitarApi } from "./api";

export async function obtenerEstablecimientos(
  token: string,
  empresaId: number,
  signal?: AbortSignal
): Promise<Establecimiento[]> {
  const datos = await solicitarApi<unknown>("api/establecimientos", {
    token,
    signal,
    parametros: { empresaId },
  });
  return comprobarLista<Establecimiento>(datos);
}

export async function obtenerPotreros(
  token: string,
  establecimientoId: number,
  signal?: AbortSignal
): Promise<Potrero[]> {
  const datos = await solicitarApi<unknown>("api/potreros", {
    token,
    signal,
    parametros: { establecimientoId },
  });
  return comprobarLista<Potrero>(datos);
}

export async function obtenerCampanias(
  token: string,
  empresaId: number,
  potreroId: number,
  signal?: AbortSignal
): Promise<Campania[]> {
  const datos = await solicitarApi<unknown>("api/campanias", {
    token,
    signal,
    parametros: { empresaId, potreroId },
  });
  return comprobarLista<Campania>(datos);
}

export async function obtenerCultivos(
  token: string,
  signal?: AbortSignal
): Promise<Cultivo[]> {
  const datos = await solicitarApi<unknown>("api/cultivos", { token, signal });
  return comprobarLista<Cultivo>(datos);
}
