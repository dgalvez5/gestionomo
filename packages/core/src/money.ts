/**
 * Convierte texto escrito por una persona ("12,50", "1.234,56", "12.5") a céntimos.
 * Devuelve null si no es un importe válido.
 */
export function parseEuros(input: string): number | null {
  let s = input.trim().replace(/\s|€/g, "");
  if (s === "") return null;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    // El último separador es el decimal; el otro son miles.
    const decimal = lastComma > lastDot ? "," : ".";
    const thousands = decimal === "," ? "." : ",";
    s = s.split(thousands).join("").replace(decimal, ".");
  } else if (lastComma > -1) {
    s = s.replace(",", ".");
  }

  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

const formatter = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

export function formatEuros(cents: number): string {
  return formatter.format(cents / 100);
}

/** Aplica un porcentaje a un importe en céntimos, redondeando al céntimo. */
export function percentOf(cents: number, rate: number): number {
  return Math.round((cents * rate) / 100);
}
