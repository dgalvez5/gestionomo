import { percentOf } from "./money.ts";
import { isInQuarter, isInYearUpToQuarter } from "./quarter.ts";
import type { NewEntry, Quarter } from "./types.ts";

export interface QuarterSummary {
  quarter: Quarter;
  incomeBaseCents: number;
  /** IVA repercutido (cobrado a clientes). */
  vatOutputCents: number;
  expenseBaseCents: number;
  /** IVA soportado deducible (pagado a proveedores). */
  vatInputCents: number;
  /** Estimación del resultado del modelo 303: positivo = a pagar. */
  modelo303Cents: number;
  /** Ingresos menos gastos deducibles del trimestre. */
  netIncomeCents: number;
  /** Estimación del modelo 130 (estimación directa), nunca negativa. */
  modelo130Cents: number;
}

const MODELO_130_RATE = 20;

function deductibleExpenses(entries: NewEntry[]) {
  return entries.filter((e) => e.kind === "expense" && e.deductible);
}

function incomes(entries: NewEntry[]) {
  return entries.filter((e) => e.kind === "income");
}

function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}

/**
 * Pago fraccionado del 130 acumulado hasta el trimestre `q`, antes de restar
 * los pagos de trimestres anteriores.
 */
function cumulative130(entries: NewEntry[], q: Quarter): number {
  const ytd = entries.filter((e) => isInYearUpToQuarter(e.date, q));
  const income = sum(incomes(ytd).map((e) => e.baseCents));
  const expenses = sum(deductibleExpenses(ytd).map((e) => e.baseCents));
  const withholdings = sum(
    incomes(ytd).map((e) => percentOf(e.baseCents, e.withholdingRate)),
  );
  return percentOf(income - expenses, MODELO_130_RATE) - withholdings;
}

/** Simplificación: los pagos previos se calculan como lo que habría salido en cada trimestre anterior. */
function previous130Payments(entries: NewEntry[], q: Quarter): number {
  let paid = 0;
  for (let t = 1; t < q.quarter; t++) {
    const prev: Quarter = { year: q.year, quarter: t as Quarter["quarter"] };
    paid += Math.max(0, cumulative130(entries, prev) - paid);
  }
  return paid;
}

/**
 * Resumen orientativo de un trimestre. NO es asesoramiento fiscal: no contempla
 * prorrata, recargo de equivalencia, módulos, operaciones intracomunitarias, etc.
 */
export function summarizeQuarter(entries: NewEntry[], q: Quarter): QuarterSummary {
  const inQ = entries.filter((e) => isInQuarter(e.date, q));
  const inc = incomes(inQ);
  const exp = deductibleExpenses(inQ);

  const incomeBaseCents = sum(inc.map((e) => e.baseCents));
  const vatOutputCents = sum(inc.map((e) => percentOf(e.baseCents, e.vatRate)));
  const expenseBaseCents = sum(exp.map((e) => e.baseCents));
  const vatInputCents = sum(exp.map((e) => percentOf(e.baseCents, e.vatRate)));

  const modelo130Cents = Math.max(
    0,
    cumulative130(entries, q) - previous130Payments(entries, q),
  );

  return {
    quarter: q,
    incomeBaseCents,
    vatOutputCents,
    expenseBaseCents,
    vatInputCents,
    modelo303Cents: vatOutputCents - vatInputCents,
    netIncomeCents: incomeBaseCents - expenseBaseCents,
    modelo130Cents,
  };
}
