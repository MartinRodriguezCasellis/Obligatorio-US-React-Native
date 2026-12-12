import { Redirect } from "expo-router";
import { useAuth } from "../context/AuthContext";

export default function Entrada() {
  const { autenticada, empresaActual } = useAuth();

  if (!autenticada) {
    return <Redirect href="/login" />;
  }

  if (!empresaActual) {
    return <Redirect href="/contexto" />;
  }

  return <Redirect href="/inicio" />;
}
