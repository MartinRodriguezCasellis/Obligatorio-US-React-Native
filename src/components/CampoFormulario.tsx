import { Text, TextInput, TextInputProps, View } from "react-native";

type Props = TextInputProps & {
  etiqueta: string;
  error?: string;
};

export function CampoFormulario({ etiqueta, error, ...props }: Props) {
  return (
    <View className="gap-2">
      <Text className="text-base font-semibold text-ink">{etiqueta}</Text>

      <TextInput
        accessibilityLabel={etiqueta}
        placeholderTextColor="#768e9c"
        className={`min-h-12 rounded-none border bg-white px-4 py-3 text-base text-ink ${
          error ? "border-error" : "border-muted-soft"
        }`}
        {...props}
      />

      {error ? (
        <Text accessibilityRole="alert" className="text-sm text-red-800">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
