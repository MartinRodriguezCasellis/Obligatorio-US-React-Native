import * as SecureStore from 'expo-secure-store';
import type { SesionGuardada } from '../types/auth';

const CLAVE = 'siga.sesion.v1';
let cola: Promise<unknown> = Promise.resolve();
function enOrden<T>(accion: () => Promise<T>): Promise<T> {
  const resultado = cola.then(accion, accion);
  cola = resultado.catch(() => undefined);
  return resultado;
}

export function leerSesion(): Promise<SesionGuardada | null> {
  return enOrden(async () => {
    const raw = await SecureStore.getItemAsync(CLAVE);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw) as Partial<SesionGuardada> | null;
      if (s && typeof s.token === 'string' && s.token.trim() && typeof s.urlApi === 'string'
        && typeof s.venceEnUtc === 'string' && Number.isFinite(Date.parse(s.venceEnUtc))
        && Number.isInteger(s.usuarioId) && Number(s.usuarioId) > 0
        && (s.empresaId === null || (Number.isInteger(s.empresaId) && Number(s.empresaId) > 0))) {
        return s as SesionGuardada;
      }
    } catch {  }
    await SecureStore.deleteItemAsync(CLAVE);
    return null;
  });
}

export function guardarSesion(sesion: SesionGuardada): Promise<void> {
  return enOrden(() => SecureStore.setItemAsync(CLAVE, JSON.stringify(sesion)));
}

export function borrarSesion(): Promise<void> {
  return enOrden(async () => {
    try { await SecureStore.deleteItemAsync(CLAVE); }
    catch { await SecureStore.setItemAsync(CLAVE, 'null'); }
  });
}
