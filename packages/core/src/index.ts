export * from "./types.ts";
export * from "./money.ts";
export * from "./quarter.ts";
export * from "./taxes.ts";
export * from "./validation.ts";
export * from "./filter.ts";

/** Categorías de gasto sugeridas. El usuario puede escribir otras. */
export const DEFAULT_CATEGORIES = [
  "Material de oficina",
  "Software y suscripciones",
  "Equipos informáticos",
  "Suministros",
  "Telefonía e internet",
  "Combustible y transporte",
  "Dietas",
  "Formación",
  "Servicios profesionales",
  "Publicidad",
  "Seguros",
  "Cuota de autónomos",
  "Otros",
] as const;
