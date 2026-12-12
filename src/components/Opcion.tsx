import { Pressable, Text } from "react-native";

type Props = {
  titulo: string;
  detalle?: string;
  seleccionada: boolean;
  onPress: () => void;
};

export function Opcion({ titulo, detalle, seleccionada, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionada }}
      onPress={onPress}
      className={`gap-1 rounded-2xl border p-4 ${
        seleccionada ? "border-primary bg-mint" : "border-hairline bg-white"
      }`}
    >
      <Text
        className={`text-base font-semibold ${
          seleccionada ? "text-on-primary" : "text-ink"
        }`}
      >
        {titulo}
      </Text>
      {detalle ? <Text className="text-sm text-muted">{detalle}</Text> : null}
    </Pressable>
  );
}
