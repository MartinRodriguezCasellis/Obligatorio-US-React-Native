import { Pressable, Text } from "react-native";

type Props = {
  titulo: string;
  onPress: () => void;
  disabled?: boolean;
  secundario?: boolean;
};

export function Boton({
  titulo,
  onPress,
  disabled = false,
  secundario = false,
}: Props) {
  const estiloFondo = secundario
    ? "border border-hairline bg-mint active:opacity-80"
    : "bg-primary active:opacity-80";
  const estiloTexto = secundario ? "text-ink" : "text-on-primary";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 w-full justify-center rounded-full px-6 py-4 ${estiloFondo} ${
        disabled ? "opacity-50" : ""
      }`}
    >
      <Text className={`text-center text-lg font-semibold ${estiloTexto}`}>
        {titulo}
      </Text>
    </Pressable>
  );
}
