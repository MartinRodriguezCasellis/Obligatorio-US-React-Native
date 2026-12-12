export type Identidad = {
  id: number;
  nombreCompleto: string;
  email: string;
};

export type LoginDto = { email: string; password: string };

export type LoginRespuesta = {
  token: string;
  tipo: 'Bearer';
  venceEnUtc: string;
  usuario: Identidad;
};

export type EmpresaAccesible = {
  empresaId: number;
  nombre: string;
  roles: { rolId: number; nombre: string }[];
};

export type MiAcceso = {
  usuario: Identidad;
  administradorGeneral: boolean;
  empresas: EmpresaAccesible[];
};

export type SesionGuardada = {
  token: string;
  venceEnUtc: string;
  usuarioId: number;
  empresaId: number | null;
  urlApi: string;
};
