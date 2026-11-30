import ExcelJS from "exceljs";
import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import type { Entry } from "@gestionomo/core";
import { attachmentExportName, buildQuarterExport, slugify } from "../src/index.ts";

const entry = (over: Partial<Entry>): Entry => ({
  id: 1,
  kind: "expense",
  date: "2026-11-03",
  counterparty: "Coworking Centro",
  description: "",
  category: "Suministros",
  baseCents: 15000,
  vatRate: 21,
  withholdingRate: 0,
  deductible: true,
  attachment: null,
  createdAt: "2026-11-03T10:00:00Z",
  ...over,
});

describe("nombres de archivo", () => {
  it("quita acentos y caracteres raros", () => {
    expect(slugify("Peñalara & Cía. S.L.")).toBe("Penalara-Cia-S-L");
    expect(slugify("../../etc/passwd")).toBe("etc-passwd");
    expect(slugify("¿¿??")).toBe("sin-nombre");
  });

  it("nombra los justificantes de forma legible", () => {
    const e = entry({ id: 12, attachment: "0b1c2d3e-0000-0000-0000-000000000000.PDF" });
    expect(attachmentExportName(e)).toBe("2026-11-03_gasto_Coworking-Centro_12.pdf");
  });
});

describe("buildQuarterExport", () => {
  const entries = [
    entry({ id: 1, attachment: "aaaaaaaa-0000-0000-0000-000000000000.pdf" }),
    entry({ id: 2, kind: "income", date: "2026-10-15", counterparty: "Estudio Norte SL", baseCents: 300000, withholdingRate: 15, deductible: false }),
    entry({ id: 3, attachment: "bbbbbbbb-0000-0000-0000-000000000000.jpg" }), // adjunto perdido
    entry({ id: 4, date: "2026-07-01", attachment: "cccccccc-0000-0000-0000-000000000000.pdf" }), // otro trimestre
  ];
  const files: Record<string, Uint8Array> = {
    "aaaaaaaa-0000-0000-0000-000000000000.pdf": new TextEncoder().encode("%PDF-ticket"),
    "cccccccc-0000-0000-0000-000000000000.pdf": new TextEncoder().encode("%PDF-otro"),
  };

  it("genera un ZIP con Excel, justificantes del trimestre y LEEME", async () => {
    const result = await buildQuarterExport({
      entries,
      quarter: { year: 2026, quarter: 4 },
      readAttachment: async (name) => files[name] ?? null,
    });

    expect(result.fileName).toBe("Gestionomo_2026-4T.zip");
    expect(result.missingAttachments).toEqual(["bbbbbbbb-0000-0000-0000-000000000000.jpg"]);

    const zip = unzipSync(result.zip);
    expect(Object.keys(zip).sort()).toEqual([
      "Gestionomo_2026-4T.xlsx",
      "LEEME.txt",
      "justificantes/2026-11-03_gasto_Coworking-Centro_1.pdf",
    ]);
    expect(new TextDecoder().decode(zip["justificantes/2026-11-03_gasto_Coworking-Centro_1.pdf"])).toBe("%PDF-ticket");

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(zip["Gestionomo_2026-4T.xlsx"]!.buffer as ArrayBuffer);
    expect(wb.worksheets.map((s) => s.name)).toEqual(["Resumen", "Ingresos", "Gastos"]);

    const gastos = wb.getWorksheet("Gastos")!;
    expect(gastos.rowCount).toBe(5); // cabecera + 2 gastos + total + total deducible
    expect(gastos.getRow(5).getCell(5).value).toMatchObject({ formula: "SUMIF(I2:I3,\"Sí\",E2:E3)" });
    expect(gastos.getRow(2).getCell(1).value).toEqual(new Date("2026-11-03T00:00:00Z"));
    expect(gastos.getRow(2).getCell(10).value).toBe("justificantes/2026-11-03_gasto_Coworking-Centro_1.pdf");
    expect(gastos.getRow(4).getCell(5).value).toMatchObject({ formula: "SUM(E2:E3)" });

    const ingresos = wb.getWorksheet("Ingresos")!;
    // 3.000 € + 21 % IVA − 15 % retención = 3.180 €
    expect(ingresos.getRow(2).getCell(9).value).toBe(3180);

    const resumen = wb.getWorksheet("Resumen")!;
    const modelo303 = resumen.getRows(1, resumen.rowCount)!.find((r) => String(r.getCell(1).value).startsWith("Modelo 303"));
    // 630 € repercutido − 2 × 31,50 € soportado
    expect(modelo303?.getCell(2).value).toBe(567);
  });

  it("funciona con un trimestre vacío", async () => {
    const result = await buildQuarterExport({
      entries: [],
      quarter: { year: 2026, quarter: 1 },
      readAttachment: async () => null,
    });
    expect(Object.keys(unzipSync(result.zip)).sort()).toEqual(["Gestionomo_2026-1T.xlsx", "LEEME.txt"]);
  });
});
