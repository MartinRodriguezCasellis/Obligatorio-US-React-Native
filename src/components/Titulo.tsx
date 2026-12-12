import { Text, View } from "react-native";

type Props = {
  etiqueta?: string;
  titulo: string;
  descripcion?: string;
};

export function Titulo({ etiqueta, titulo, descripcion }: Props) {
  return (
    <View className="gap-1">
      {etiqueta ? (
        <Text className="text-sm font-bold tracking-widest text-muted">
          {etiqueta}
        </Text>
      ) : null}
      <Text className="text-3xl font-black uppercase leading-8 text-ink">
        {titulo}
      </Text>
      {descripcion ? (
        <Text className="text-base leading-6 text-body">{descripcion}</Text>
      ) : null}
    </View>
  );
}
