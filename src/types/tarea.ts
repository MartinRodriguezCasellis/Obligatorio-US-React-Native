
export type EstadoTarea = "Pendiente" | "EnCurso" | "Realizada" | "Cancelada";

export type ResultadoEvaluacion =
  | "Resuelto"
  | "Parcial"
  | "NoResuelto"
  | "NoConcluyente";

export type UbicacionEfectiva = {
  latitud: number;
  longitud: number;
  origen: "Propia" | "Evento";
};

export type AvanceTarea = {
  superficieInformadaHa: number;
  superficieTotalHa: number | null;
  jornadasActivas: number;
  jornadasSinSuperficie: number;
};

export type EvaluacionActual = {
  id: number;
  fechaHoraEvaluacion: string;
  resultado: ResultadoEvaluacion;
};

export type Tarea = {
  id: number;
  campaniaId: number;
  eventoOrigenId: number | null;
  tipoTareaId: number;
  tipoTareaCodigo: string;
  contratistaId: number | null;
  creadaPorId: number;
  fechaHoraCreacion: string;
  descripcion: string;
  latitud: number | null;
  longitud: number | null;
  superficieObjetivoHa: number | null;
  estado: EstadoTarea;
  cerradaPorId: number | null;
  fechaHoraCierre: string | null;
  costoTotal: number | null;
  activo: boolean;
  ubicacionEfectiva: UbicacionEfectiva;
  avance: AvanceTarea;
  evaluacionActual: EvaluacionActual | null;
};

export type TipoTarea = {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
};
