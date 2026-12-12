export type Ejecucion = {
  id: number;
  tareaId: number;
  fechaHoraRealizacion: string;
  realizadaPorId: number | null;
  registradaPorId: number;
  superficieTrabajadaHa: number | null;
  observaciones: string | null;
  activo: boolean;
  contratistaId: number | null;
};

export type CrearEjecucion = {
  tareaId: number;
  claveCliente: string;
  fechaHoraRealizacion: string;
  realizadaPorId: number | null;
  superficieTrabajadaHa: number | null;
  observaciones: string | null;
  insumosUtilizados: { insumoId: number; cantidad: number }[];
  maquinariaUtilizadaIds: number[];
};

export type EjecutorDisponible = {
  usuarioId: number;
  nombreCompleto: string;
};
