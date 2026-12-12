import type { Identidad, LoginDto, LoginRespuesta, MiAcceso } from '../types/auth';
import { ErrorApi, solicitarApi } from './api';

function registro(valor: unknown): valor is Record<string, unknown> {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}
function id(valor: unknown): valor is number { return Number.isInteger(valor) && Number(valor) > 0; }
function texto(valor: unknown): valor is string { return typeof valor === 'string' && valor.trim().length > 0; }
function identidad(valor: unknown): valor is Identidad {
  return registro(valor) && id(valor.id) && texto(valor.nombreCompleto) && texto(valor.email);
}
function invalida(): never { throw new ErrorApi('La respuesta de acceso de la API no es válida.', 'respuesta'); }

export async function loginApi(dto: LoginDto, signal?: AbortSignal): Promise<LoginRespuesta> {
  const datos = await solicitarApi<unknown>('api/auth/login', {
    method: 'POST', body: { email: dto.email.trim().toLowerCase(), password: dto.password }, signal,
  });
  if (!registro(datos) || !texto(datos.token) || datos.tipo !== 'Bearer' || !identidad(datos.usuario)
    || !texto(datos.venceEnUtc) || !Number.isFinite(Date.parse(datos.venceEnUtc))
    || Date.parse(datos.venceEnUtc) <= Date.now()) invalida();
  return datos as LoginRespuesta;
}

export async function meApi(token: string, signal?: AbortSignal): Promise<MiAcceso> {
  const datos = await solicitarApi<unknown>('api/auth/me', { token, signal });
  if (!registro(datos) || !identidad(datos.usuario) || typeof datos.administradorGeneral !== 'boolean'
    || !Array.isArray(datos.empresas)) invalida();
  const empresas = datos.empresas;
  if (!empresas.every(e => registro(e) && id(e.empresaId) && texto(e.nombre) && Array.isArray(e.roles)
    && e.roles.every(r => registro(r) && id(r.rolId) && texto(r.nombre)))
    || new Set(empresas.map(e => e.empresaId)).size !== empresas.length) invalida();
  return datos as MiAcceso;
}
