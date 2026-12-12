
export type Establecimiento = {
  id: number;
  empresaId: number;
  nombre: string;
  ubicacion: string | null;
  latitud: number | null;
  longitud: number | null;
  superficieHa: number;
  activo: boolean;
};

export type LimitesPotrero = {
  type: "Polygon";
  coordinates: number[][][];
};

export type Potrero = {
  id: number;
  establecimientoId: number;
  nombre: string;
  limitesGeoJson: LimitesPotrero | null;
  superficieHa: number;
  activo: boolean;
};

export type EstadoCultivo = "EnCurso" | "Cosechado" | "Perdido";

export type CultivoCampania = {
  id: number;
  campaniaId: number;
  cultivoId: number;
  estado: EstadoCultivo;
  fechaFin: string | null;
  observaciones: string | null;
  activo: boolean;
};

export type Campania = {
  id: number;
  potreroId: number;
  fechaInicio: string;
  fechaFin: string | null;
  activo: boolean;
  cultivos: CultivoCampania[];
};

export type Cultivo = {
  id: number;
  nombre: string;
  activo: boolean;
};
