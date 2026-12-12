import { ErrorApi } from "../services/api";
import { baseLocal } from "./database";

export async function guardarCache(clave: string, datos: unknown) {
  const db = await baseLocal();
  await db.runAsync(
    "INSERT OR REPLACE INTO cache (clave, datos, actualizado) VALUES (?, ?, ?)",
    clave,
    JSON.stringify(datos),
    new Date().toISOString()
  );
}

export async function leerCache<T>(clave: string): Promise<T | null> {
  const db = await baseLocal();
  const fila = await db.getFirstAsync<{ datos: string }>(
    "SELECT datos FROM cache WHERE clave = ?",
    clave
  );
  return fila ? (JSON.parse(fila.datos) as T) : null;
}

export function sinConexion(error: unknown) {
  return error instanceof ErrorApi && (error.tipo === "red" || error.tipo === "tiempo");
}

export async function conCache<T>(clave: string, cargar: () => Promise<T>): Promise<T> {
  try {
    const datos = await cargar();
    await guardarCache(clave, datos);
    return datos;
  } catch (error) {
    if (!sinConexion(error)) throw error;
    const guardado = await leerCache<T>(clave);
    if (guardado === null) throw error;
    return guardado;
  }
}
