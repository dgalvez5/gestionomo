import { DatabaseSync } from "node:sqlite";
import type { Entry, NewEntry } from "@gestionomo/core";

/** Fila tal y como está en SQLite (snake_case, booleanos como 0/1). */
interface EntryRow {
  id: number;
  kind: Entry["kind"];
  date: string;
  counterparty: string;
  description: string;
  category: string;
  base_cents: number;
  vat_rate: number;
  withholding_rate: number;
  deductible: number;
  attachment: string | null;
  created_at: string;
}

const toEntry = (r: EntryRow): Entry => ({
  id: r.id,
  kind: r.kind,
  date: r.date,
  counterparty: r.counterparty,
  description: r.description,
  category: r.category,
  baseCents: r.base_cents,
  vatRate: r.vat_rate as Entry["vatRate"],
  withholdingRate: r.withholding_rate as Entry["withholdingRate"],
  deductible: r.deductible === 1,
  attachment: r.attachment,
  createdAt: r.created_at,
});

/** Migraciones en orden. Añade siempre al final; nunca modifiques una ya publicada. */
const MIGRATIONS = [
  `CREATE TABLE entries (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     kind TEXT NOT NULL CHECK (kind IN ('expense', 'income')),
     date TEXT NOT NULL,
     counterparty TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '',
     category TEXT NOT NULL,
     base_cents INTEGER NOT NULL,
     vat_rate INTEGER NOT NULL,
     withholding_rate INTEGER NOT NULL DEFAULT 0,
     deductible INTEGER NOT NULL DEFAULT 1,
     attachment TEXT,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
   );
   CREATE INDEX entries_date ON entries(date);`,
];

export function openDatabase(file: string) {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const version = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  for (let i = version; i < MIGRATIONS.length; i++) {
    db.exec("BEGIN");
    db.exec(MIGRATIONS[i]!);
    db.exec(`PRAGMA user_version = ${i + 1}`);
    db.exec("COMMIT");
  }

  return {
    listEntries(from?: string, to?: string): Entry[] {
      const rows = (
        from && to
          ? db.prepare("SELECT * FROM entries WHERE date BETWEEN ? AND ? ORDER BY date DESC, id DESC").all(from, to)
          : db.prepare("SELECT * FROM entries ORDER BY date DESC, id DESC").all()
      ) as unknown as EntryRow[];
      return rows.map(toEntry);
    },

    listEntriesOfYear(year: number): Entry[] {
      return this.listEntries(`${year}-01-01`, `${year}-12-31`);
    },

    getEntry(id: number): Entry | undefined {
      const row = db.prepare("SELECT * FROM entries WHERE id = ?").get(id) as unknown as EntryRow | undefined;
      return row ? toEntry(row) : undefined;
    },

    insertEntry(e: NewEntry, attachment: string | null): Entry {
      const result = db
        .prepare(
          `INSERT INTO entries (kind, date, counterparty, description, category, base_cents, vat_rate, withholding_rate, deductible, attachment)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(e.kind, e.date, e.counterparty, e.description, e.category, e.baseCents, e.vatRate, e.withholdingRate, e.deductible ? 1 : 0, attachment);
      return this.getEntry(Number(result.lastInsertRowid))!;
    },

    updateEntry(id: number, e: NewEntry, attachment: string | null): Entry | undefined {
      const changes = db
        .prepare(
          `UPDATE entries SET kind = ?, date = ?, counterparty = ?, description = ?, category = ?,
             base_cents = ?, vat_rate = ?, withholding_rate = ?, deductible = ?, attachment = ?
           WHERE id = ?`,
        )
        .run(e.kind, e.date, e.counterparty, e.description, e.category, e.baseCents, e.vatRate, e.withholdingRate, e.deductible ? 1 : 0, attachment, id).changes;
      return changes > 0 ? this.getEntry(id) : undefined;
    },

    /** Copia consistente de la base de datos aunque esté en uso (incluye lo pendiente del WAL). */
    snapshotTo(file: string): void {
      db.prepare("VACUUM INTO ?").run(file);
    },

    deleteEntry(id: number): boolean {
      return db.prepare("DELETE FROM entries WHERE id = ?").run(id).changes > 0;
    },

    close(): void {
      db.close();
    },

    listCategories(): string[] {
      const rows = db.prepare("SELECT DISTINCT category FROM entries ORDER BY category").all() as { category: string }[];
      return rows.map((r) => r.category);
    },
  };
}

export type Db = ReturnType<typeof openDatabase>;
