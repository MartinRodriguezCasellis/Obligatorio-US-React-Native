import * as SecureStore from "expo-secure-store";

const CLAVE_URL = "siga.urlApi.v1";

function esIpDeRedLocal(host: string): boolean {
  return (
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)
  );
}

export function normalizarUrlApi(valor: string | undefined | null): string {
  if (!valor?.trim()) {
    throw new Error("Configurá la dirección del servidor de SIGA.");
  }

  let texto = valor.trim();
  if (!/^[a-z]+:\/\//i.test(texto)) {
    texto = `http://${texto}`;
  }

  let url: URL;
  try {
    url = new URL(texto);
  } catch {
    throw new Error("La dirección del servidor no es válida.");
  }

  const esHttps = url.protocol === "https:";
  const esHttpLocal = url.protocol === "http:" && esIpDeRedLocal(url.hostname);

  if (!esHttps && !esHttpLocal) {
    throw new Error(
      "Usá https, o http con la IP local de la PC (por ejemplo 192.168.1.22:5121)."
    );
  }

  if (url.username || url.password || url.search || url.hash) {
    throw new Error(
      "La dirección no debe incluir usuario, contraseña, consulta ni fragmento."
    );
  }

  if (
    url.hostname.endsWith(".invalid") ||
    url.pathname.replace(/\/$/, "").endsWith("/api")
  ) {
    throw new Error("Indicá la dirección del servidor, sin /api al final.");
  }

  return url.href.replace(/\/+$/, "");
}

let urlGuardada: string | null = null;
let cargada = false;

export function urlPorDefecto(): string | null {
  try {
    return normalizarUrlApi(process.env.EXPO_PUBLIC_API_URL);
  } catch {
    return null;
  }
}

export async function cargarUrlGuardada() {
  if (cargada) return;
  try {
    const valor = await SecureStore.getItemAsync(CLAVE_URL);
    urlGuardada = valor ? normalizarUrlApi(valor) : null;
  } catch {
    urlGuardada = null;
  }
  cargada = true;
}

export async function guardarUrlApi(valor: string) {
  const normalizada = normalizarUrlApi(valor);
  await SecureStore.setItemAsync(CLAVE_URL, normalizada);
  urlGuardada = normalizada;
  return normalizada;
}

export async function restablecerUrlApi() {
  await SecureStore.deleteItemAsync(CLAVE_URL);
  urlGuardada = null;
}

export function reiniciarUrlApi() {
  urlGuardada = null;
  cargada = false;
}

export function obtenerUrlApi(): string {
  if (urlGuardada) return urlGuardada;
  return normalizarUrlApi(process.env.EXPO_PUBLIC_API_URL);
}

export type ResultadoPrueba = { correcta: boolean; mensaje: string };

export async function probarConexion(valor: string): Promise<ResultadoPrueba> {
  let url: string;
  try {
    url = normalizarUrlApi(valor);
  } catch (error) {
    return { correcta: false, mensaje: (error as Error).message };
  }

  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 6000);
  try {
    const respuesta = await fetch(`${url}/api/auth/me`, {
      headers: { Accept: "application/json" },
      signal: controlador.signal,
    });
    if (respuesta.status === 401) {
      return { correcta: true, mensaje: "Conexión correcta: respondió la API de SIGA." };
    }
    return {
      correcta: false,
      mensaje: `El servidor respondió (código ${respuesta.status}), pero no parece la API de SIGA.`,
    };
  } catch {
    return {
      correcta: false,
      mensaje:
        "No se pudo conectar. Revisá la IP, que la API esté encendida y que el teléfono esté en la misma red.",
    };
  } finally {
    clearTimeout(limite);
  }
}
