import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../components/Boton";
import { CampoFormulario } from "../../components/CampoFormulario";
import { useAuth } from "../../context/AuthContext";
import { ErrorApi } from "../../services/api";
import { obtenerUrlApi } from "../../utils/configuracion";

type ErroresLogin = {
  email?: string;
  password?: string;
};

function leerErrorConfiguracion(): string | null {
  try {
    obtenerUrlApi();
    return null;
  } catch (error) {
    return (error as Error).message;
  }
}

function validarFormulario(email: string, password: string): ErroresLogin {
  const errores: ErroresLogin = {};
  const emailLimpio = email.trim();

  if (
    !emailLimpio ||
    emailLimpio.length > 254 ||
    !/^[^\s@]+@[^\s@]+$/.test(emailLimpio)
  ) {
    errores.email = "Ingresá un email válido.";
  }

  if (!password.length) {
    errores.password = "Ingresá tu contraseña.";
  }

  return errores;
}

export default function LoginScreen() {
  const { iniciarSesion, restaurarSesion, cerrarSesion, ocupada, aviso } =
    useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresLogin>({});

  const enviando = useRef(false);
  const [, setRevision] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setRevision((valor) => valor + 1);
    }, [])
  );
  const errorConfiguracion = leerErrorConfiguracion();

  async function manejarIngresar() {
    if (enviando.current || ocupada) return;

    const validaciones = validarFormulario(email, password);
    setErrores(validaciones);
    setError(null);

    if (Object.keys(validaciones).length > 0) return;

    enviando.current = true;
    const credenciales = { email, password };

    setPassword("");

    try {
      await iniciarSesion(credenciales);
    } catch (e) {
      let mensaje = e instanceof Error ? e.message : "No se pudo iniciar sesión.";

      if (e instanceof ErrorApi) {
        setErrores({
          email: e.errores.Email?.join(" "),
          password: e.errores.Password?.join(" "),
        });

        if (e.reintentarEnSegundos) {
          mensaje += ` Volvé a intentar en ${e.reintentarEnSegundos} segundos.`;
        }
      }

      setError(mensaje);
    } finally {
      enviando.current = false;
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center p-6"
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-5">
            <Text className="text-6xl font-black text-ink">SIGA</Text>
            <Text className="text-xl font-semibold text-ink">Ingresar</Text>
            <Text className="text-base text-muted">
              Usá tu cuenta de SIGA para elegir la empresa de trabajo.
            </Text>

            {aviso ? (
              <Text accessibilityRole="alert" className="text-base text-body">
                {aviso}
              </Text>
            ) : null}

            {errorConfiguracion ? (
              <Text accessibilityRole="alert" className="text-base text-red-800">
                {errorConfiguracion}
              </Text>
            ) : null}

            <CampoFormulario
              etiqueta="Email"
              value={email}
              onChangeText={setEmail}
              error={errores.email}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              editable={!ocupada}
            />

            <CampoFormulario
              etiqueta="Contraseña"
              value={password}
              onChangeText={setPassword}
              error={errores.password}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              editable={!ocupada}
              onSubmitEditing={() => void manejarIngresar()}
            />

            {error ? (
              <Text accessibilityRole="alert" className="text-base text-red-800">
                {error}
              </Text>
            ) : null}

            <Boton
              titulo={ocupada ? "Ingresando…" : "Ingresar"}
              disabled={ocupada || !!errorConfiguracion}
              onPress={() => void manejarIngresar()}
            />

            <Boton
              titulo="Reintentar restaurar sesión"
              secundario
              disabled={ocupada || !!errorConfiguracion}
              onPress={() => void restaurarSesion()}
            />

            <Boton
              titulo="Borrar sesión guardada"
              secundario
              disabled={ocupada}
              onPress={() => void cerrarSesion()}
            />

            {}
            <Boton
              titulo="Configurar servidor"
              secundario
              disabled={ocupada}
              onPress={() => router.push("/configuracion")}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
