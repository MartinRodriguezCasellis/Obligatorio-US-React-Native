import { obtenerUrlApi } from '../utils/configuracion';

type TipoError = 'http' | 'red' | 'tiempo' | 'cancelacion' | 'respuesta';

export class ErrorApi extends Error {
  constructor(
    message: string,
    public readonly tipo: TipoError,
    public readonly status?: number,
    public readonly errores: Record<string, string[]> = {},
    public readonly reintentarEnSegundos?: number,
  ) {
    super(message);
    this.name = 'ErrorApi';
  }
}

type Opciones = {
  method?: 'GET' | 'POST';
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  parametros?: Record<string, string | number>;
};

export async function solicitarApi<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  if (!/^api\/[a-z0-9/-]+$/.test(ruta)) throw new Error('Ruta de API no válida.');
  const consulta = Object.entries(opciones.parametros ?? {})
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`)
    .join('&');
  const url = `${obtenerUrlApi()}/${ruta}${consulta ? `?${consulta}` : ''}`;
  const esFormulario = typeof FormData !== 'undefined' && opciones.body instanceof FormData;
  const controller = new AbortController();
  let vencio = false;
  const cancelar = () => controller.abort();
  opciones.signal?.addEventListener('abort', cancelar);
  if (opciones.signal?.aborted) cancelar();
  const timer = setTimeout(() => { vencio = true; controller.abort(); }, opciones.timeoutMs ?? 20000);
  try {
    const response = await fetch(url, {
      method: opciones.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(opciones.body !== undefined && !esFormulario ? { 'Content-Type': 'application/json' } : {}),
        ...(opciones.token ? { Authorization: `Bearer ${opciones.token}` } : {}),
      },
      ...(opciones.body !== undefined
        ? { body: esFormulario ? (opciones.body as FormData) : JSON.stringify(opciones.body) }
        : {}),
      signal: controller.signal,
    });
    const texto = response.status === 204 ? '' : await response.text();
    let datos: unknown;
    try { datos = texto ? JSON.parse(texto) : undefined; } catch {  }
    if (!response.ok) {
      const problema = datos && typeof datos === 'object' ? datos as Record<string, unknown> : {};
      const errores: Record<string, string[]> = {};
      if (problema.errors && typeof problema.errors === 'object') {
        for (const [campo, mensajes] of Object.entries(problema.errors)) {
          if (Array.isArray(mensajes) && mensajes.every(m => typeof m === 'string')) errores[campo] = mensajes;
        }
      }
      const mensajes: Record<number, string> = {
        400: 'Revisá los datos ingresados.', 401: 'La autenticación no es válida. Ingresá nuevamente.',
        403: 'No tenés permiso para esta operación.', 404: 'El recurso no está disponible.',
        409: 'La operación entró en conflicto. Consultá el estado actual.',
        429: 'Demasiados intentos. Esperá antes de volver a ingresar.',
      };
      const titulo = typeof problema.title === 'string' && response.status < 500 ? problema.title : undefined;
      const espera = Number(response.headers.get('Retry-After'));
      throw new ErrorApi(titulo ?? mensajes[response.status] ?? 'La API no pudo completar la solicitud.',
        'http', response.status, errores, espera > 0 && Number.isFinite(espera) ? espera : undefined);
    }
    if (response.status !== 204 && datos === undefined) {
      throw new ErrorApi('La API devolvió una respuesta que no se pudo interpretar.', 'respuesta');
    }
    return datos as T;
  } catch (error) {
    if (error instanceof ErrorApi) throw error;
    if (opciones.signal?.aborted) throw new ErrorApi('La solicitud se canceló.', 'cancelacion');
    if (vencio) throw new ErrorApi('La API tardó demasiado en responder. Volvé a intentar.', 'tiempo');
    throw new ErrorApi('No se pudo conectar con la API. Revisá la red, la URL y el certificado HTTPS.', 'red');
  } finally {
    clearTimeout(timer);
    opciones.signal?.removeEventListener('abort', cancelar);
  }
}

export function comprobarLista<T>(datos: unknown): T[] {
  if (!Array.isArray(datos)) {
    throw new ErrorApi(
      "La API devolvió una lista que no se pudo interpretar.",
      "respuesta"
    );
  }
  return datos as T[];
}
