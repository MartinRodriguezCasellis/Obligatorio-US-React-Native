import * as SQLite from "expo-sqlite";

let promesa: Promise<SQLite.SQLiteDatabase> | undefined;

async function abrir() {
  const db = await SQLite.openDatabaseAsync("siga-movil.db");
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS cola_envios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      usuario_id INTEGER NOT NULL,
      empresa_id INTEGER NOT NULL,
      clave_cliente TEXT NOT NULL UNIQUE,
      payload TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      error TEXT,
      creado TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cache (
      clave TEXT PRIMARY KEY NOT NULL,
      datos TEXT NOT NULL,
      actualizado TEXT NOT NULL
    );
  `);
  return db;
}

export function baseLocal() {
  return (promesa ??= abrir());
}

export function reiniciarBaseLocal() {
  promesa = undefined;
}
