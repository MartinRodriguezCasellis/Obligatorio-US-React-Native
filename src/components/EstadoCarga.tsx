import { ActivityIndicator, Text, View } from "react-native";

type Props = {
  texto?: string;
};

export function EstadoCarga({ texto = "Comprobando tu sesión…" }: Props) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-canvas p-6">
      <ActivityIndicator size="large" color="#163300" />
      <Text className="text-base text-body">{texto}</Text>
    </View>
  );
}
