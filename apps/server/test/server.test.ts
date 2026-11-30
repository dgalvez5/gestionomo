import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { NewEntry } from "@gestionomo/core";
import { buildBackup, BACKUP_DB_NAME } from "../src/backup.ts";
import { openDatabase, type Db } from "../src/db.ts";

const sample: NewEntry = {
  kind: "expense",
  date: "2026-11-03",
  counterparty: "Coworking Centro",
  description: "Cuota",
  category: "Suministros",
  baseCents: 15000,
  vatRate: 21,
  withholdingRate: 0,
  deductible: true,
};

let dir: string;
let db: Db;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "gestionomo-test-"));
  db = openDatabase(join(dir, "gestionomo.db"));
});

afterEach(() => db.close());

describe("updateEntry", () => {
  it("modifica todos los campos y conserva id y fecha de creación", () => {
    const created = db.insertEntry(sample, "a.pdf");
    const updated = db.updateEntry(
      created.id,
      { ...sample, counterparty: "Coworking Norte", baseCents: 18000, vatRate: 10, deductible: false },
      null,
    );
    expect(updated).toMatchObject({
      id: created.id,
      createdAt: created.createdAt,
      counterparty: "Coworking Norte",
      baseCents: 18000,
      vatRate: 10,
      deductible: false,
      attachment: null,
    });
  });

  it("devuelve undefined si el apunte no existe", () => {
    expect(db.updateEntry(999, sample, null)).toBeUndefined();
  });
});

describe("buildBackup", () => {
  it("incluye una copia válida de la base de datos y los adjuntos", async () => {
    db.insertEntry(sample, "ticket.pdf");
    db.insertEntry({ ...sample, counterparty: "Repsol" }, null);
    const attachments = join(dir, "adjuntos");
    mkdirSync(attachments);
    writeFileSync(join(attachments, "ticket.pdf"), "%PDF-ticket");

    const { fileName, zip } = await buildBackup(db, attachments);
    expect(fileName).toMatch(/^gestionomo-copia-\d{4}-\d{2}-\d{2}\.zip$/);

    const files = unzipSync(zip);
    expect(Object.keys(files).sort()).toEqual(["adjuntos/ticket.pdf", BACKUP_DB_NAME]);
    expect(new TextDecoder().decode(files["adjuntos/ticket.pdf"])).toBe("%PDF-ticket");

    // La copia se puede abrir y contiene los apuntes.
    const restoredPath = join(dir, "restaurada.db");
    writeFileSync(restoredPath, files[BACKUP_DB_NAME]!);
    const restored = new DatabaseSync(restoredPath);
    const { n } = restored.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number };
    restored.close();
    expect(n).toBe(2);
  });

  it("funciona aunque todavía no exista la carpeta de adjuntos", async () => {
    const { zip } = await buildBackup(db, join(dir, "no-existe"));
    expect(Object.keys(unzipSync(zip))).toEqual([BACKUP_DB_NAME]);
  });
});
