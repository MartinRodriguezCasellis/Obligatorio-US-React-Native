export type TareaInsumo = {
  tareaId: number;
  insumoId: number;
  cantidad: number;
  activo: boolean;
  nombre: string;
  unidadMedida: string;
};

export type TareaMaquinaria = {
  tareaId: number;
  maquinariaId: number;
  activo: boolean;
  nombre: string;
  identificacion: string | null;
};

export type Contratista = {
  id: number;
  empresaId: number;
  nombreORazonSocial: string;
  documentoORut: string | null;
  telefono: string | null;
  activo: boolean;
};

export type Insumo = {
  id: number;
  empresaId: number;
  nombre: string;
  unidadMedida: string;
  activo: boolean;
};

export type Maquinaria = {
  id: number;
  empresaId: number;
  nombre: string;
  identificacion: string | null;
  activo: boolean;
};
