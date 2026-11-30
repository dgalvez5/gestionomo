import type { Quarter } from "./types.ts";

export function quarterOf(isoDate: string): Quarter {
  const [y, m] = isoDate.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) throw new Error(`Fecha no válida: ${isoDate}`);
  return { year: y, quarter: Math.ceil(m / 3) as Quarter["quarter"] };
}

export function isInQuarter(isoDate: string, q: Quarter): boolean {
  const d = quarterOf(isoDate);
  return d.year === q.year && d.quarter === q.quarter;
}

/** ¿La fecha está en el año de `q` y en su trimestre o uno anterior? (para acumulados del 130) */
export function isInYearUpToQuarter(isoDate: string, q: Quarter): boolean {
  const d = quarterOf(isoDate);
  return d.year === q.year && d.quarter <= q.quarter;
}

/**
 * Último día habitual de presentación de los modelos 303 y 130.
 * T1-T3: día 20 del mes siguiente. T4: 30 de enero del año siguiente.
 * Cuando cae en festivo o fin de semana, la AEAT suele trasladarlo: consulta su calendario.
 */
export function filingDeadline(q: Quarter): string {
  switch (q.quarter) {
    case 1:
      return `${q.year}-04-20`;
    case 2:
      return `${q.year}-07-20`;
    case 3:
      return `${q.year}-10-20`;
    case 4:
      return `${q.year + 1}-01-30`;
  }
}

export function quarterLabel(q: Quarter): string {
  return `${q.quarter}T ${q.year}`;
}
