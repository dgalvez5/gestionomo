import type { EntryKind, NewEntry } from "./types.ts";

export interface EntryFilter {
  /** Texto libre: busca en proveedor/cliente, concepto y categoría. */
  text?: string;
  kind?: EntryKind | "all";
  /** Categoría exacta; vacío = todas. */
  category?: string;
}

/** Minúsculas y sin acentos, para que "peñalara" encuentre "Peñalara" y "cafe" encuentre "Café". */
export function normalizeText(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function filterEntries<T extends NewEntry>(entries: T[], filter: EntryFilter): T[] {
  const words = normalizeText(filter.text ?? "").split(/\s+/).filter(Boolean);
  const kind = filter.kind ?? "all";
  const category = filter.category ?? "";

  return entries.filter((e) => {
    if (kind !== "all" && e.kind !== kind) return false;
    if (category && e.category !== category) return false;
    if (words.length === 0) return true;
    const haystack = normalizeText(`${e.counterparty} ${e.description} ${e.category}`);
    // Todas las palabras deben aparecer, en cualquier orden.
    return words.every((w) => haystack.includes(w));
  });
}
