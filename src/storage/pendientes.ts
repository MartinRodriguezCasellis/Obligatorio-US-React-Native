import { CrearEjecucion } from "../types/ejecucion";
import { CrearEvento } from "../types/evento";
import { baseLocal } from "./database";

export type Pendiente =
  | (DatosPendiente & { tipo: "evento"; payload: CrearEvento })
  | (DatosPendiente & { tipo: "jornada"; payload: CrearEjecucion });

type DatosPendiente = {
  id: number;
  usuarioId: number;
  empresaId: number;
  claveCliente: string;
  descripcion: string;
  error: string | null;
  creado: string;
};

type NuevoPendiente =
  | { tipo: "evento"; payload: CrearEvento }
  | { tipo: "jornada"; payload: CrearEjecucion };

type Fila = {
  id: number;
  tipo: string;
  usuario_id: number;
  empresa_id: number;
  clave_cliente: string;
  payload: string;
  descripcion: string;
  error: string | null;
  creado: string;
};

function aPendiente(fila: Fila): Pendiente {
  return {
    id: fila.id,
    tipo: fila.tipo,
    usuarioId: fila.usuario_id,
    empresaId: fila.empresa_id,
    claveCliente: fila.clave_cliente,
    payload: JSON.parse(fila.payload),
    descripcion: fila.descripcion,
    error: fila.error,
    creado: fila.creado,
  } as Pendiente;
}

export async function encolar(
  nuevo: NuevoPendiente,
  usuarioId: number,
  empresaId: number,
  descripcion: string
) {
  const db = await baseLocal();
  await db.runAsync(
    `INSERT OR IGNORE INTO cola_envios
       (tipo, usuario_id, empresa_id, clave_cliente, payload, descripcion, error, creado)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
    nuevo.tipo,
    usuarioId,
    empresaId,
    nuevo.payload.claveCliente,
    JSON.stringify(nuevo.payload),
    descripcion,
    new Date().toISOString()
  );
}

export async function listarPendientes(usuarioId: number): Promise<Pendiente[]> {
  const db = await baseLocal();
  const filas = await db.getAllAsync<Fila>(
    "SELECT * FROM cola_envios WHERE usuario_id = ? ORDER BY id ASC",
    usuarioId
  );
  return filas.map(aPendiente);
}

export async function contarPendientes(usuarioId: number) {
  const db = await baseLocal();
  const fila = await db.getFirstAsync<{ cantidad: number }>(
    "SELECT COUNT(*) AS cantidad FROM cola_envios WHERE usuario_id = ?",
    usuarioId
  );
  return fila?.cantidad ?? 0;
}

export async function marcarError(id: number, mensaje: string) {
  const db = await baseLocal();
  await db.runAsync("UPDATE cola_envios SET error = ? WHERE id = ?", mensaje, id);
}

export async function borrarPendiente(id: number) {
  const db = await baseLocal();
  await db.runAsync("DELETE FROM cola_envios WHERE id = ?", id);
}
