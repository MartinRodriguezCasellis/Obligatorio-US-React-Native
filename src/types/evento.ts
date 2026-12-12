
export type CategoriaEvento =
  | "Maleza"
  | "Plaga"
  | "Enfermedad"
  | "Climatico"
  | "Otro";

export type TipoEvento = {
  id: number;
  nombre: string;
  categoria: CategoriaEvento;
  activo: boolean;
};

export type Evento = {
  id: number;
  campaniaId: number;
  tipoEventoId: number;
  registradoPorId: number;
  fechaHoraOcurrencia: string;
  latitud: number;
  longitud: number;
  descripcion: string;
  activo: boolean;
};

export type CrearEvento = {
  campaniaId: number;
  claveCliente: string;
  tipoEventoId: number;
  fechaHoraOcurrencia: string;
  latitud: number;
  longitud: number;
  descripcion: string;
};
