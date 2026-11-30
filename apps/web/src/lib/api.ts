import type { Entry, Quarter, QuarterSummary } from "@gestionomo/core";

export class ApiError extends Error {
  constructor(public errors: Record<string, string>) {
    super(Object.values(errors).join(" "));
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.errors ?? { general: data.error ?? "Error inesperado" });
  return data as T;
}

const qs = (q: Quarter) => `year=${q.year}&quarter=${q.quarter}`;

export const api = {
  listEntries: (q: Quarter) => request<Entry[]>(`/api/entries?${qs(q)}`),
  summary: (q: Quarter) => request<QuarterSummary>(`/api/summary?${qs(q)}`),
  categories: () => request<string[]>("/api/categories"),
  createEntry: (form: FormData) => request<Entry>("/api/entries", { method: "POST", body: form }),
  updateEntry: (id: number, form: FormData) => request<Entry>(`/api/entries/${id}`, { method: "PUT", body: form }),
  backupUrl: () => "/api/backup",
  deleteEntry: (id: number) => request<void>(`/api/entries/${id}`, { method: "DELETE" }),
  attachmentUrl: (name: string) => `/api/attachments/${name}`,
  exportUrl: (q: Quarter) => `/api/export?${qs(q)}`,
};
