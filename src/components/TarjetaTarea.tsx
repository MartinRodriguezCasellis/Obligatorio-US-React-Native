import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { AvanceTarea, EstadoTarea, Tarea } from "../types/tarea";

export const ESTADOS_TAREA: Record<EstadoTarea, { texto: string; clase: string }> = {
  Pendiente: { texto: "Pendiente", clase: "bg-amber-100 text-amber-800" },
  EnCurso: { texto: "En curso", clase: "bg-sky-100 text-sky-800" },
  Realizada: { texto: "Realizada", clase: "bg-mint text-on-primary" },
  Cancelada: { texto: "Cancelada", clase: "bg-hairline text-ink" },
};

export function describirAvance(avance: AvanceTarea, objetivoHa: number | null) {
  if (avance.jornadasActivas === 0) {
    return "Sin jornadas registradas";
  }

  const jornadas =
    avance.jornadasActivas === 1
      ? "1 jornada"
      : `${avance.jornadasActivas} jornadas`;

  const superficie =
    objetivoHa !== null
      ? `${avance.superficieInformadaHa} de ${objetivoHa} ha`
      : `${avance.superficieInformadaHa} ha`;

  return `${superficie} · ${jornadas}`;
}

export function codigoTarea(id: number) {
  return `T-${String(id).padStart(3, "0")}`;
}

type Props = {
  tarea: Tarea;
  nombreTipo: string;
};

export function TarjetaTarea({ tarea, nombreTipo }: Props) {
  const estado = ESTADOS_TAREA[tarea.estado];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/tareas/${tarea.id}`)}
      className="gap-2 rounded-2xl border border-hairline bg-white p-5 shadow-sm"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-bold text-on-primary">{codigoTarea(tarea.id)}</Text>
        <Text
          className={`rounded-full px-3 py-1 text-xs font-bold ${estado.clase}`}
        >
          {estado.texto}
        </Text>
      </View>

      <Text className="text-lg font-bold text-ink">{nombreTipo}</Text>
      <Text className="text-base text-body">{tarea.descripcion}</Text>
      <Text className="text-sm text-muted">
        {describirAvance(tarea.avance, tarea.superficieObjetivoHa)}
      </Text>
    </Pressable>
  );
}
