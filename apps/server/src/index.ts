import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { quarterOf, summarizeQuarter, validateNewEntry, type NewEntry, type Quarter } from "@gestionomo/core";
import { buildQuarterExport } from "@gestionomo/export";
import { buildBackup } from "./backup.ts";
import { openDatabase } from "./db.ts";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../../..");
const DATA_DIR = resolve(process.env.GESTIONOMO_DATA ?? join(ROOT, "data"));
const ATTACHMENTS_DIR = join(DATA_DIR, "adjuntos");
const WEB_DIST = join(ROOT, "apps/web/dist");
const PORT = Number(process.env.PORT ?? 3210);
const HOST = process.env.HOST ?? "127.0.0.1";

const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png", ".webp", ".heic"]);
const MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".heic": "image/heic",
};

mkdirSync(ATTACHMENTS_DIR, { recursive: true });
const db = openDatabase(join(DATA_DIR, "gestionomo.db"));

function parseQuarter(year?: string, quarter?: string): Quarter {
  const now = quarterOf(new Date().toISOString().slice(0, 10));
  const y = Number(year) || now.year;
  const q = Number(quarter);
  return { year: y, quarter: (q >= 1 && q <= 4 ? q : now.quarter) as Quarter["quarter"] };
}

function quarterRange(q: Quarter): [string, string] {
  const startMonth = (q.quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;
  const lastDay = new Date(Date.UTC(q.year, endMonth, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return [`${q.year}-${pad(startMonth)}-01`, `${q.year}-${pad(endMonth)}-${lastDay}`];
}

type ParsedEntryForm =
  | { ok: true; value: NewEntry; file: File | null; removeAttachment: boolean }
  | { ok: false; errors: Record<string, string> };

/** Valida el formulario (alta o edición) y el posible adjunto, sin escribir nada en disco. */
async function parseEntryForm(bodyPromise: Promise<Record<string, string | File>>): Promise<ParsedEntryForm> {
  const body = await bodyPromise;
  const result = validateNewEntry({
    ...body,
    baseCents: Number(body.baseCents),
    vatRate: Number(body.vatRate),
    withholdingRate: Number(body.withholdingRate ?? 0),
  });
  if (!result.ok) return result;

  const file = body.attachment instanceof File && body.attachment.size > 0 ? body.attachment : null;
  if (file) {
    if (!ALLOWED_EXTENSIONS.has(extname(file.name).toLowerCase()))
      return { ok: false, errors: { attachment: "Formato no admitido (PDF o imagen)." } };
    if (file.size > MAX_ATTACHMENT_BYTES) return { ok: false, errors: { attachment: "El archivo supera los 15 MB." } };
  }
  return { ok: true, value: result.value, file, removeAttachment: body.removeAttachment === "true" };
}

async function saveAttachment(file: File): Promise<string> {
  // Nombre aleatorio: nunca usamos el nombre que manda el cliente como ruta.
  const name = `${randomUUID()}${extname(file.name).toLowerCase()}`;
  await writeFile(join(ATTACHMENTS_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

const api = new Hono()
  .get("/entries", (c) => {
    const q = parseQuarter(c.req.query("year"), c.req.query("quarter"));
    return c.json(db.listEntries(...quarterRange(q)));
  })

  .post("/entries", async (c) => {
    const parsed = await parseEntryForm(c.req.parseBody());
    if (!parsed.ok) return c.json({ errors: parsed.errors }, 400);
    const attachment = parsed.file ? await saveAttachment(parsed.file) : null;
    return c.json(db.insertEntry(parsed.value, attachment), 201);
  })

  .put("/entries/:id", async (c) => {
    const existing = db.getEntry(Number(c.req.param("id")));
    if (!existing) return c.json({ error: "No encontrado" }, 404);
    const parsed = await parseEntryForm(c.req.parseBody());
    if (!parsed.ok) return c.json({ errors: parsed.errors }, 400);

    // Adjunto: se sustituye si llega uno nuevo, se quita si se pide, y si no se conserva.
    let attachment = existing.attachment;
    if (parsed.file) attachment = await saveAttachment(parsed.file);
    else if (parsed.removeAttachment) attachment = null;

    const updated = db.updateEntry(existing.id, parsed.value, attachment);
    if (existing.attachment && existing.attachment !== attachment)
      await unlink(join(ATTACHMENTS_DIR, existing.attachment)).catch(() => {});
    return c.json(updated);
  })

  .delete("/entries/:id", async (c) => {
    const entry = db.getEntry(Number(c.req.param("id")));
    if (!entry) return c.json({ error: "No encontrado" }, 404);
    db.deleteEntry(entry.id);
    if (entry.attachment) await unlink(join(ATTACHMENTS_DIR, entry.attachment)).catch(() => {});
    return c.body(null, 204);
  })

  .get("/attachments/:name", async (c) => {
    const name = c.req.param("name");
    if (!/^[0-9a-f-]{36}\.[a-z]+$/.test(name)) return c.json({ error: "No encontrado" }, 404);
    const path = join(ATTACHMENTS_DIR, name);
    if (!existsSync(path)) return c.json({ error: "No encontrado" }, 404);
    return c.body(await readFile(path), 200, {
      "Content-Type": MIME[extname(name)] ?? "application/octet-stream",
    });
  })

  .get("/summary", (c) => {
    const q = parseQuarter(c.req.query("year"), c.req.query("quarter"));
    // El 130 es acumulado anual, así que necesitamos todo el año.
    return c.json(summarizeQuarter(db.listEntriesOfYear(q.year), q));
  })

  .get("/categories", (c) => c.json(db.listCategories()))

  .get("/backup", async (c) => {
    const { fileName, zip } = await buildBackup(db, ATTACHMENTS_DIR);
    return c.body(zip as Uint8Array<ArrayBuffer>, 200, {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    });
  })

  .get("/export", async (c) => {
    const q = parseQuarter(c.req.query("year"), c.req.query("quarter"));
    const result = await buildQuarterExport({
      entries: db.listEntriesOfYear(q.year),
      quarter: q,
      readAttachment: async (name) => {
        const path = join(ATTACHMENTS_DIR, name);
        return existsSync(path) ? new Uint8Array(await readFile(path)) : null;
      },
    });
    if (result.missingAttachments.length > 0)
      console.warn(`⚠️  Adjuntos no encontrados en disco: ${result.missingAttachments.join(", ")}`);
    return c.body(result.zip as Uint8Array<ArrayBuffer>, 200, {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${result.fileName}"`,
    });
  });

const app = new Hono().route("/api", api);

// En producción, el mismo servidor sirve la interfaz ya compilada.
if (existsSync(WEB_DIST)) {
  app.use("/*", serveStatic({ root: WEB_DIST }));
}

serve({ fetch: app.fetch, port: PORT, hostname: HOST }, (info) => {
  console.log(`🪙 Gestionomo en http://${HOST}:${info.port}`);
  console.log(`   Datos en ${DATA_DIR}`);
});
