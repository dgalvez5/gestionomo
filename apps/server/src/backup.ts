import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync, type Zippable } from "fflate";
import type { Db } from "./db.ts";

export const BACKUP_DB_NAME = "gestionomo.db";

/**
 * Genera un ZIP con todo lo necesario para restaurar Gestionomo:
 * una copia consistente de la base de datos y la carpeta de adjuntos.
 * Para restaurar: parar la app y descomprimir el ZIP dentro de la carpeta de datos.
 */
export async function buildBackup(db: Db, attachmentsDir: string): Promise<{ fileName: string; zip: Uint8Array }> {
  const snapshot = join(tmpdir(), `gestionomo-${randomUUID()}.db`);
  try {
    db.snapshotTo(snapshot);
    const files: Zippable = {
      [BACKUP_DB_NAME]: new Uint8Array(await readFile(snapshot)),
    };

    if (existsSync(attachmentsDir)) {
      for (const name of await readdir(attachmentsDir)) {
        // Los adjuntos ya van comprimidos (PDF, JPG…): se guardan tal cual.
        files[`adjuntos/${name}`] = [new Uint8Array(await readFile(join(attachmentsDir, name))), { level: 0 }];
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    return { fileName: `gestionomo-copia-${today}.zip`, zip: zipSync(files) };
  } finally {
    await rm(snapshot, { force: true });
  }
}
