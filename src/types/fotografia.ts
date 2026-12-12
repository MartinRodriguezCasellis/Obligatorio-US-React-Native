export type Fotografia = {
  id: number;
  eventoId: number | null;
  ejecucionTareaId: number | null;
  tomadaPorId: number;
  fechaHoraToma: string;
  latitud: number;
  longitud: number;
  claveArchivo: string;
  activo: boolean;
  urlArchivo: string;
};

export type ContextoFoto =
  | { eventoId: number; ejecucionTareaId?: undefined }
  | { ejecucionTareaId: number; eventoId?: undefined };

export type FotoLocal = {
  idLocal: string;
  claveCliente: string;
  usuarioId: number | null;
  uri: string;
  eventoId: number | null;
  ejecucionTareaId: number | null;
  fechaHoraToma: string;
  latitud: number;
  longitud: number;
  estado: "pendiente" | "incierta";
};
