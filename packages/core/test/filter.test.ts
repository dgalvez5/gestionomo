import { describe, expect, it } from "vitest";
import { filterEntries, normalizeText, type NewEntry } from "../src/index.ts";

const e = (kind: NewEntry["kind"], counterparty: string, category: string, description = ""): NewEntry => ({
  kind,
  date: "2026-11-01",
  counterparty,
  description,
  category,
  baseCents: 100,
  vatRate: 21,
  withholdingRate: 0,
  deductible: true,
});

const entries = [
  e("expense", "Repsol", "Combustible y transporte"),
  e("expense", "Café Peñalara", "Dietas", "Comida con cliente"),
  e("income", "Estudio Norte SL", "Ingresos", "Desarrollo web"),
  e("expense", "JetBrains", "Software y suscripciones"),
];

const names = (list: NewEntry[]) => list.map((x) => x.counterparty);

describe("filterEntries", () => {
  it("sin filtros devuelve todo", () => {
    expect(filterEntries(entries, {})).toHaveLength(4);
  });

  it("filtra por tipo", () => {
    expect(names(filterEntries(entries, { kind: "income" }))).toEqual(["Estudio Norte SL"]);
    expect(filterEntries(entries, { kind: "expense" })).toHaveLength(3);
  });

  it("filtra por categoría exacta", () => {
    expect(names(filterEntries(entries, { category: "Dietas" }))).toEqual(["Café Peñalara"]);
  });

  it("busca sin distinguir mayúsculas ni acentos", () => {
    expect(names(filterEntries(entries, { text: "penalara" }))).toEqual(["Café Peñalara"]);
    expect(names(filterEntries(entries, { text: "CAFE" }))).toEqual(["Café Peñalara"]);
  });

  it("busca en concepto y categoría, con varias palabras en cualquier orden", () => {
    expect(names(filterEntries(entries, { text: "web" }))).toEqual(["Estudio Norte SL"]);
    expect(names(filterEntries(entries, { text: "suscripciones jet" }))).toEqual(["JetBrains"]);
    expect(filterEntries(entries, { text: "repsol web" })).toHaveLength(0);
  });

  it("combina filtros", () => {
    expect(filterEntries(entries, { kind: "income", text: "repsol" })).toHaveLength(0);
  });

  it("normaliza texto", () => {
    expect(normalizeText("  Ñandú ÁRBOL ")).toBe("nandu arbol");
  });
});
