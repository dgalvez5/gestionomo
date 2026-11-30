import { describe, expect, it } from "vitest";
import {
  filingDeadline,
  parseEuros,
  quarterOf,
  summarizeQuarter,
  validateNewEntry,
  type NewEntry,
} from "../src/index.ts";

const income = (date: string, base: number, withholding: 0 | 7 | 15 = 15): NewEntry => ({
  kind: "income",
  date,
  counterparty: "Cliente SL",
  description: "",
  category: "Servicios",
  baseCents: base * 100,
  vatRate: 21,
  withholdingRate: withholding,
  deductible: false,
});

const expense = (date: string, base: number, deductible = true): NewEntry => ({
  kind: "expense",
  date,
  counterparty: "Proveedor",
  description: "",
  category: "Software y suscripciones",
  baseCents: base * 100,
  vatRate: 21,
  withholdingRate: 0,
  deductible,
});

describe("parseEuros", () => {
  it.each([
    ["12,50", 1250],
    ["12.5", 1250],
    ["1.234,56", 123456],
    ["1,234.56", 123456],
    ["  99 € ", 9900],
    ["0,01", 1],
  ])("%s → %i céntimos", (input, cents) => {
    expect(parseEuros(input)).toBe(cents);
  });

  it.each(["", "abc", "12,345", "1..2"])("rechaza %s", (input) => {
    expect(parseEuros(input)).toBeNull();
  });
});

describe("trimestres", () => {
  it("asigna el trimestre por mes", () => {
    expect(quarterOf("2026-01-01")).toEqual({ year: 2026, quarter: 1 });
    expect(quarterOf("2026-06-30")).toEqual({ year: 2026, quarter: 2 });
    expect(quarterOf("2026-12-31")).toEqual({ year: 2026, quarter: 4 });
  });

  it("calcula el plazo de presentación", () => {
    expect(filingDeadline({ year: 2026, quarter: 1 })).toBe("2026-04-20");
    expect(filingDeadline({ year: 2026, quarter: 4 })).toBe("2027-01-30");
  });
});

describe("summarizeQuarter", () => {
  it("estima 303 y 130 de un trimestre", () => {
    const entries = [income("2026-02-10", 3000), expense("2026-02-15", 500), expense("2026-03-01", 100, false)];
    const s = summarizeQuarter(entries, { year: 2026, quarter: 1 });

    expect(s.vatOutputCents).toBe(63000); // 21 % de 3.000
    expect(s.vatInputCents).toBe(10500); // solo el gasto deducible
    expect(s.modelo303Cents).toBe(52500);
    expect(s.netIncomeCents).toBe(250000);
    // 20 % de 2.500 = 500, menos retenciones 15 % de 3.000 = 450 → 50 €
    expect(s.modelo130Cents).toBe(5000);
  });

  it("descuenta en el 130 los pagos de trimestres anteriores", () => {
    const entries = [income("2026-02-10", 3000, 0), income("2026-05-10", 3000, 0)];
    const t1 = summarizeQuarter(entries, { year: 2026, quarter: 1 });
    const t2 = summarizeQuarter(entries, { year: 2026, quarter: 2 });
    expect(t1.modelo130Cents).toBe(60000);
    // Acumulado 6.000 × 20 % = 1.200, menos 600 ya pagados
    expect(t2.modelo130Cents).toBe(60000);
  });

  it("nunca da un 130 negativo", () => {
    const entries = [expense("2026-02-15", 5000)];
    expect(summarizeQuarter(entries, { year: 2026, quarter: 1 }).modelo130Cents).toBe(0);
  });
});

describe("validateNewEntry", () => {
  it("acepta un gasto válido y aplica valores por defecto", () => {
    const r = validateNewEntry({ kind: "expense", date: "2026-03-01", counterparty: " Amazon ", baseCents: 1000, vatRate: 21 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.counterparty).toBe("Amazon");
      expect(r.value.category).toBe("Sin categoría");
      expect(r.value.deductible).toBe(true);
      expect(r.value.withholdingRate).toBe(0);
    }
  });

  it("devuelve errores legibles", () => {
    const r = validateNewEntry({ kind: "expense", date: "ayer", baseCents: -5, vatRate: 7 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["baseCents", "counterparty", "date", "vatRate"]);
  });
});
