const dos = (valor: number) => String(valor).padStart(2, "0");

export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-");
  if (!anio || !mes || !dia) return fecha;
  return `${dia}/${mes}/${anio}`;
}

export function formatearFechaHora(instante: string): string {
  const fecha = new Date(instante);
  if (Number.isNaN(fecha.getTime())) return instante;

  return `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}

export function fechaYHoraActual(ahora = new Date()): [string, string] {
  return [
    `${dos(ahora.getDate())}/${dos(ahora.getMonth() + 1)}/${ahora.getFullYear()}`,
    `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`,
  ];
}

export function aIsoConOffset(fecha: string, hora: string): string | null {
  const f = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(fecha.trim());
  const h = /^(\d{2}):(\d{2})$/.exec(hora.trim());
  if (!f || !h) return null;

  const [dia, mes, anio] = [Number(f[1]), Number(f[2]), Number(f[3])];
  const [horas, minutos] = [Number(h[1]), Number(h[2])];
  const local = new Date(anio, mes - 1, dia, horas, minutos);

  if (
    local.getFullYear() !== anio ||
    local.getMonth() !== mes - 1 ||
    local.getDate() !== dia ||
    local.getHours() !== horas ||
    local.getMinutes() !== minutos
  ) {
    return null;
  }

  const diferencia = -local.getTimezoneOffset();
  const signo = diferencia >= 0 ? "+" : "-";
  const absoluta = Math.abs(diferencia);
  const offset = `${signo}${dos(Math.floor(absoluta / 60))}:${dos(absoluta % 60)}`;

  return `${anio}-${dos(mes)}-${dos(dia)}T${dos(horas)}:${dos(minutos)}:00${offset}`;
}

export function leerDecimal(
  texto: string,
  decimales: number
): number | null | undefined {
  const limpio = texto.trim().replace(",", ".");
  if (limpio === "") return null;

  const patron = new RegExp(`^[0-9]+([.][0-9]{1,${decimales}})?$`);
  if (!patron.test(limpio)) return undefined;

  const valor = Number(limpio);
  return valor > 0 ? valor : undefined;
}

export function leerCoordenada(texto: string, limite: number): number | undefined {
  const limpio = texto.trim().replace(",", ".");
  if (!/^-?[0-9]+([.][0-9]{1,6})?$/.test(limpio)) return undefined;

  const valor = Number(limpio);
  return Math.abs(valor) <= limite ? valor : undefined;
}

export function isoConOffset(fecha: Date): string {
  const diferencia = -fecha.getTimezoneOffset();
  const signo = diferencia >= 0 ? "+" : "-";
  const absoluta = Math.abs(diferencia);
  const offset = `${signo}${dos(Math.floor(absoluta / 60))}:${dos(absoluta % 60)}`;

  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}:${dos(fecha.getSeconds())}${offset}`;
}
