export function crearClaveCliente(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (caracter) => {
    const aleatorio = Math.floor(Math.random() * 16);
    const valor = caracter === "x" ? aleatorio : (aleatorio % 4) + 8;
    return valor.toString(16);
  });
}
