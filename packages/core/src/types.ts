/** Un apunte es un gasto o un ingreso. Los importes se guardan siempre en céntimos (enteros). */
export type EntryKind = "expense" | "income";

/** Tipos de IVA habituales en España. */
export const VAT_RATES = [21, 10, 4, 0] as const;
export type VatRate = (typeof VAT_RATES)[number];

/** Retención de IRPF en facturas emitidas por profesionales. */
export const WITHHOLDING_RATES = [0, 7, 15] as const;
export type WithholdingRate = (typeof WITHHOLDING_RATES)[number];

export interface NewEntry {
  kind: EntryKind;
  /** Fecha de la factura o ticket, formato ISO `YYYY-MM-DD`. */
  date: string;
  /** Proveedor (gasto) o cliente (ingreso). */
  counterparty: string;
  description: string;
  category: string;
  /** Base imponible en céntimos. */
  baseCents: number;
  vatRate: VatRate;
  /** Solo ingresos: retención de IRPF aplicada por el cliente. */
  withholdingRate: WithholdingRate;
  /** Solo gastos: si es deducible para la actividad. */
  deductible: boolean;
}

export interface Entry extends NewEntry {
  id: number;
  /** Nombre del archivo adjunto (ticket, factura) si existe. */
  attachment: string | null;
  createdAt: string;
}

export interface Quarter {
  year: number;
  /** 1 a 4 */
  quarter: 1 | 2 | 3 | 4;
}
