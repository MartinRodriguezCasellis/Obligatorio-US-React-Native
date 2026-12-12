import { ReactNode } from "react";
import { Text, View } from "react-native";

type Props = {
  titulo?: string;
  subtitulo?: string;
  children: ReactNode;
};

export function Tarjeta({ titulo, subtitulo, children }: Props) {
  return (
    <View className="gap-3 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
      {titulo ? (
        <View className="gap-1">
          <Text className="text-xs font-bold uppercase tracking-widest text-muted">
            {titulo}
          </Text>
          {subtitulo ? (
            <Text className="text-base font-semibold text-ink">{subtitulo}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}
