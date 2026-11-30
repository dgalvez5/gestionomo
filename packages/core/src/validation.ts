import { VAT_RATES, WITHHOLDING_RATES, type NewEntry } from "./types.ts";

export type ValidationResult =
  | { ok: true; value: NewEntry }
  | { ok: false; errors: Record<string, string> };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Valida datos que vienen de fuera (formulario, API, importadores). */
export function validateNewEntry(input: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  const o = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;

  const kind = o.kind;
  if (kind !== "expense" && kind !== "income") errors.kind = "Elige gasto o ingreso.";

  const date = String(o.date ?? "");
  if (!ISO_DATE.test(date) || Number.isNaN(Date.parse(date))) errors.date = "Fecha no válida.";

  const counterparty = String(o.counterparty ?? "").trim();
  if (!counterparty) errors.counterparty = kind === "income" ? "Indica el cliente." : "Indica el proveedor.";

  const baseCents = Number(o.baseCents);
  if (!Number.isInteger(baseCents) || baseCents <= 0) errors.baseCents = "El importe debe ser mayor que cero.";

  const vatRate = Number(o.vatRate);
  if (!(VAT_RATES as readonly number[]).includes(vatRate)) errors.vatRate = "Tipo de IVA no válido.";

  const withholdingRate = kind === "income" ? Number(o.withholdingRate ?? 0) : 0;
  if (!(WITHHOLDING_RATES as readonly number[]).includes(withholdingRate))
    errors.withholdingRate = "Retención no válida.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      kind: kind as NewEntry["kind"],
      date,
      counterparty,
      description: String(o.description ?? "").trim(),
      category: String(o.category ?? "").trim() || "Sin categoría",
      baseCents,
      vatRate: vatRate as NewEntry["vatRate"],
      withholdingRate: withholdingRate as NewEntry["withholdingRate"],
      deductible: kind === "income" ? false : o.deductible !== false && o.deductible !== "false",
    },
  };
}
