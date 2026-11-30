import ExcelJS from "exceljs";
import { zipSync, type Zippable } from "fflate";
import {
  filingDeadline,
  isInQuarter,
  percentOf,
  quarterLabel,
  summarizeQuarter,
  type Entry,
  type Quarter,
} from "@gestionomo/core";

export interface QuarterExportInput {
  /** Todos los apuntes del año (el 130 es acumulado anual). */
  entries: Entry[];
  quarter: Quarter;
  /** Devuelve el contenido de un adjunto, o null si ya no existe en disco. */
  readAttachment: (name: string) => Promise<Uint8Array | null>;
}

export interface QuarterExport {
  fileName: string;
  zip: Uint8Array;
  /** Adjuntos que figuraban en la base de datos pero no se encontraron. */
  missingAttachments: string[];
}

const EURO_FORMAT = '#,##0.00 "€"';
const PCT_FORMAT = '0" %"';
const DATE_FORMAT = "dd/mm/yyyy";

/** Fecha ISO → Date en UTC (Excel no tiene zona horaria: así no se desplaza un día). */
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const spanishDate = (iso: string) => iso.split("-").reverse().join("/");

/** Convierte un texto en algo seguro para un nombre de archivo en cualquier sistema. */
export function slugify(text: string, max = 40): string {
  const slug = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/, "");
  return slug || "sin-nombre";
}

/** Nombre legible para el gestor: `2026-11-03_gasto_Coworking-Centro_12.pdf` */
export function attachmentExportName(entry: Entry): string {
  const ext = entry.attachment?.match(/\.[a-z0-9]+$/i)?.[0]?.toLowerCase() ?? "";
  const kind = entry.kind === "income" ? "ingreso" : "gasto";
  return `${entry.date}_${kind}_${slugify(entry.counterparty)}_${entry.id}${ext}`;
}

const euros = (cents: number) => cents / 100;

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF8F5810" } };
  row.alignment = { vertical: "middle" };
  row.height = 20;
}

function addTotalsRow(sheet: ExcelJS.Worksheet, label: string, sumColumns: string[], dataRows: number) {
  const row = sheet.addRow([]);
  row.getCell(1).value = label;
  for (const col of sumColumns) {
    const cell = row.getCell(col);
    cell.value =
      dataRows > 0
        ? { formula: `SUM(${col}2:${col}${dataRows + 1})` }
        : 0;
    cell.numFmt = EURO_FORMAT;
  }
  row.font = { bold: true };
  row.border = { top: { style: "thin" } };
}

async function buildWorkbook(entries: Entry[], q: Quarter, attachmentNames: Map<number, string>) {
  const inQ = entries
    .filter((e) => isInQuarter(e.date, q))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const incomes = inQ.filter((e) => e.kind === "income");
  const expenses = inQ.filter((e) => e.kind === "expense");
  const summary = summarizeQuarter(entries, q);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Gestionomo";
  wb.created = new Date();

  // --- Resumen ---
  const res = wb.addWorksheet("Resumen");
  res.columns = [{ width: 42 }, { width: 18 }];
  res.addRow([`Gestionomo · Resumen del trimestre ${quarterLabel(q)}`]).font = { bold: true, size: 14 };
  res.addRow([`Plazo habitual de presentación: ${spanishDate(filingDeadline(q))}`]);
  res.addRow([]);
  const lines: [string, number][] = [
    ["Ingresos (base imponible)", summary.incomeBaseCents],
    ["IVA repercutido", summary.vatOutputCents],
    ["Gastos deducibles (base imponible)", summary.expenseBaseCents],
    ["IVA soportado deducible", summary.vatInputCents],
    ["Rendimiento neto del trimestre", summary.netIncomeCents],
    ["Modelo 303 · resultado estimado", summary.modelo303Cents],
    ["Modelo 130 · pago fraccionado estimado", summary.modelo130Cents],
  ];
  for (const [label, cents] of lines) {
    const row = res.addRow([label, euros(cents)]);
    row.getCell(2).numFmt = EURO_FORMAT;
    if (label.startsWith("Modelo")) row.font = { bold: true };
  }
  res.addRow([]);
  res.addRow(["Cifras orientativas calculadas por Gestionomo. No son asesoramiento fiscal."]).font = {
    italic: true,
    color: { argb: "FF7A7064" },
  };
  res.addRow(["El 130 se calcula con el acumulado del año, restando retenciones y pagos de trimestres anteriores."]).font = {
    italic: true,
    color: { argb: "FF7A7064" },
  };

  // --- Ingresos ---
  const inc = wb.addWorksheet("Ingresos", { views: [{ state: "frozen", ySplit: 1 }] });
  inc.columns = [
    { header: "Fecha", key: "date", width: 12, style: { numFmt: DATE_FORMAT } },
    { header: "Cliente", key: "who", width: 28 },
    { header: "Concepto", key: "desc", width: 30 },
    { header: "Base", key: "base", width: 13, style: { numFmt: EURO_FORMAT } },
    { header: "IVA %", key: "vat", width: 8, style: { numFmt: PCT_FORMAT } },
    { header: "Cuota IVA", key: "vatAmount", width: 13, style: { numFmt: EURO_FORMAT } },
    { header: "Retención %", key: "wh", width: 12, style: { numFmt: PCT_FORMAT } },
    { header: "Retención", key: "whAmount", width: 13, style: { numFmt: EURO_FORMAT } },
    { header: "Total a cobrar", key: "total", width: 15, style: { numFmt: EURO_FORMAT } },
    { header: "Justificante", key: "file", width: 46 },
  ];
  styleHeader(inc.getRow(1));
  for (const e of incomes) {
    const vat = percentOf(e.baseCents, e.vatRate);
    const wh = percentOf(e.baseCents, e.withholdingRate);
    inc.addRow({
      date: toDate(e.date),
      who: e.counterparty,
      desc: e.description,
      base: euros(e.baseCents),
      vat: e.vatRate,
      vatAmount: euros(vat),
      wh: e.withholdingRate,
      whAmount: euros(wh),
      total: euros(e.baseCents + vat - wh),
      file: attachmentNames.get(e.id) ?? "",
    });
  }
  addTotalsRow(inc, "TOTAL", ["D", "F", "H", "I"], incomes.length);

  // --- Gastos ---
  const exp = wb.addWorksheet("Gastos", { views: [{ state: "frozen", ySplit: 1 }] });
  exp.columns = [
    { header: "Fecha", key: "date", width: 12, style: { numFmt: DATE_FORMAT } },
    { header: "Proveedor", key: "who", width: 28 },
    { header: "Concepto", key: "desc", width: 30 },
    { header: "Categoría", key: "cat", width: 24 },
    { header: "Base", key: "base", width: 13, style: { numFmt: EURO_FORMAT } },
    { header: "IVA %", key: "vat", width: 8, style: { numFmt: PCT_FORMAT } },
    { header: "Cuota IVA", key: "vatAmount", width: 13, style: { numFmt: EURO_FORMAT } },
    { header: "Total", key: "total", width: 13, style: { numFmt: EURO_FORMAT } },
    { header: "Deducible", key: "ded", width: 11 },
    { header: "Justificante", key: "file", width: 46 },
  ];
  styleHeader(exp.getRow(1));
  for (const e of expenses) {
    const vat = percentOf(e.baseCents, e.vatRate);
    exp.addRow({
      date: toDate(e.date),
      who: e.counterparty,
      desc: e.description,
      cat: e.category,
      base: euros(e.baseCents),
      vat: e.vatRate,
      vatAmount: euros(vat),
      total: euros(e.baseCents + vat),
      ded: e.deductible ? "Sí" : "No",
      file: attachmentNames.get(e.id) ?? "",
    });
  }
  addTotalsRow(exp, "TOTAL", ["E", "G", "H"], expenses.length);
  const last = expenses.length + 1;
  const deductibleRow = exp.addRow([]);
  deductibleRow.getCell(1).value = "TOTAL DEDUCIBLE";
  for (const col of ["E", "G", "H"]) {
    const cell = deductibleRow.getCell(col);
    cell.value = expenses.length > 0 ? { formula: `SUMIF(I2:I${last},"Sí",${col}2:${col}${last})` } : 0;
    cell.numFmt = EURO_FORMAT;
  }
  deductibleRow.font = { bold: true };

  return { buffer: new Uint8Array(await wb.xlsx.writeBuffer()), inQ };
}

const README_TXT = (q: Quarter) => `Exportación de Gestionomo · Trimestre ${quarterLabel(q)}

Contenido:
- Gestionomo_${q.year}-${q.quarter}T.xlsx: hojas "Resumen", "Ingresos" y "Gastos".
- justificantes/: tickets y facturas, nombrados como fecha_tipo_proveedor-o-cliente_id.

Las cifras del resumen son estimaciones orientativas, no asesoramiento fiscal.
Generado con Gestionomo, software libre (AGPL-3.0).
`;

/** Genera el ZIP del trimestre listo para enviar al gestor. */
export async function buildQuarterExport({ entries, quarter, readAttachment }: QuarterExportInput): Promise<QuarterExport> {
  const inQ = entries.filter((e) => isInQuarter(e.date, quarter));
  const files: Zippable = {};
  const attachmentNames = new Map<number, string>();
  const missingAttachments: string[] = [];

  for (const e of inQ) {
    if (!e.attachment) continue;
    const data = await readAttachment(e.attachment);
    if (!data) {
      missingAttachments.push(e.attachment);
      continue;
    }
    const name = attachmentExportName(e);
    attachmentNames.set(e.id, `justificantes/${name}`);
    // Los PDF e imágenes ya van comprimidos: guardarlos sin recomprimir es más rápido.
    files[`justificantes/${name}`] = [data, { level: 0 }];
  }

  const base = `Gestionomo_${quarter.year}-${quarter.quarter}T`;
  const { buffer } = await buildWorkbook(entries, quarter, attachmentNames);
  files[`${base}.xlsx`] = [buffer, { level: 0 }];
  files["LEEME.txt"] = new TextEncoder().encode(README_TXT(quarter));

  return { fileName: `${base}.zip`, zip: zipSync(files), missingAttachments };
}
