<script lang="ts">
  import { filterEntries, formatEuros, type Entry, type EntryFilter } from "@gestionomo/core";
  import { api } from "./api";

  let {
    entries,
    editingId = null,
    onedit,
    ondeleted,
  }: {
    entries: Entry[];
    editingId?: number | null;
    onedit: (entry: Entry) => void;
    ondeleted: (id: number) => void;
  } = $props();

  let text = $state("");
  let kind = $state<NonNullable<EntryFilter["kind"]>>("all");
  let category = $state("");

  const categories = $derived(
    [...new Set(entries.filter((e) => e.kind === "expense").map((e) => e.category))].sort((a, b) => a.localeCompare(b, "es")),
  );
  const visible = $derived(filterEntries(entries, { text, kind, category }));
  const filtering = $derived(text.trim() !== "" || kind !== "all" || category !== "");
  const totals = $derived({
    income: visible.filter((e) => e.kind === "income").reduce((s, e) => s + e.baseCents, 0),
    expense: visible.filter((e) => e.kind === "expense").reduce((s, e) => s + e.baseCents, 0),
  });

  // Si la categoría elegida desaparece (otro trimestre, apunte borrado…), se quita el filtro.
  $effect(() => {
    if (category && !categories.includes(category)) category = "";
  });

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "short" });

  function clearFilters() {
    text = "";
    kind = "all";
    category = "";
  }

  async function remove(entry: Entry) {
    if (!confirm(`¿Borrar el apunte de ${entry.counterparty}? No se puede deshacer.`)) return;
    await api.deleteEntry(entry.id);
    ondeleted(entry.id);
  }
</script>

<section class="card">
  <div class="head">
    <h2>Apuntes del trimestre</h2>
    {#if entries.length > 0}
      <span class="muted count">
        {filtering ? `${visible.length} de ${entries.length}` : `${entries.length}`}
        {entries.length === 1 ? "apunte" : "apuntes"}
      </span>
    {/if}
  </div>

  {#if entries.length > 0}
    <div class="filters">
      <input type="search" placeholder="🔍 Buscar proveedor, cliente, concepto…" bind:value={text} aria-label="Buscar" />
      <div class="row">
        <div class="seg" role="radiogroup" aria-label="Tipo">
          {#each [["all", "Todos"], ["expense", "Gastos"], ["income", "Ingresos"]] as [value, label] (value)}
            <button
              type="button"
              role="radio"
              aria-checked={kind === value}
              class:active={kind === value}
              onclick={() => (kind = value as typeof kind)}>{label}</button
            >
          {/each}
        </div>
        {#if categories.length > 1}
          <select bind:value={category} aria-label="Categoría">
            <option value="">Todas las categorías</option>
            {#each categories as c (c)}<option value={c}>{c}</option>{/each}
          </select>
        {/if}
      </div>
    </div>
  {/if}

  {#if entries.length === 0}
    <p class="empty muted">Todavía no hay nada aquí. Añade tu primer gasto o ingreso. 🪙</p>
  {:else if visible.length === 0}
    <p class="empty muted">
      Ningún apunte coincide con la búsqueda.
      <button class="link" onclick={clearFilters}>Quitar filtros</button>
    </p>
  {:else}
    <ul>
      {#each visible as e (e.id)}
        <li class:editing={e.id === editingId}>
          <span class="date muted num">{fmtDate(e.date)}</span>
          <button class="who" onclick={() => onedit(e)} title="Editar apunte">
            <strong>{e.counterparty}</strong>
            <small class="muted">
              {e.category}{e.description ? ` · ${e.description}` : ""}{e.kind === "expense" && !e.deductible ? " · no deducible" : ""}
            </small>
          </button>
          {#if e.attachment}
            <a href={api.attachmentUrl(e.attachment)} target="_blank" rel="noopener" title="Ver adjunto">📎</a>
          {:else}
            <span></span>
          {/if}
          <span class="amount num" class:income={e.kind === "income"} class:expense={e.kind === "expense"}>
            {e.kind === "income" ? "+" : "−"}{formatEuros(e.baseCents)}
          </span>
          <span class="actions">
            <button class="icon" title="Editar" aria-label="Editar apunte" onclick={() => onedit(e)}>✎</button>
            <button class="icon delete" title="Borrar" aria-label="Borrar apunte" onclick={() => remove(e)}>✕</button>
          </span>
        </li>
      {/each}
    </ul>

    {#if filtering}
      <p class="subtotal muted num">
        Bases de lo mostrado:
        {#if totals.income}<span class="income">+{formatEuros(totals.income)}</span>{/if}
        {#if totals.expense}<span class="expense">−{formatEuros(totals.expense)}</span>{/if}
      </p>
    {/if}
  {/if}
</section>

<style>
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 0.75rem;
  }
  h2 { font-size: 1rem; }
  .count { font-size: 0.85rem; }
  .filters {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .filters .row {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .filters select { flex: 1; min-width: 160px; width: auto; }
  .seg {
    display: inline-flex;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 3px;
  }
  .seg button {
    border: none;
    background: transparent;
    padding: 0.3rem 0.75rem;
    font-size: 0.88rem;
    color: var(--muted);
    font-weight: 600;
  }
  .seg button.active {
    background: var(--surface);
    color: var(--text);
    box-shadow: var(--shadow);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: 4rem 1fr 1.5rem auto 3.6rem;
    align-items: center;
    gap: 0.6rem;
    padding: 0.6rem 0.4rem;
    border-top: 1px solid var(--border);
    border-radius: 6px;
  }
  li.editing {
    background: var(--accent-soft);
  }
  .who {
    display: flex;
    flex-direction: column;
    min-width: 0;
    text-align: left;
    border: none;
    background: none;
    padding: 0;
  }
  .who strong, .who small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .who:hover strong { text-decoration: underline; }
  a { text-decoration: none; }
  .amount { font-weight: 600; }
  .income { color: var(--income); }
  .expense { color: var(--expense); }
  .actions {
    display: flex;
    justify-content: flex-end;
  }
  .icon {
    border: none;
    background: none;
    color: var(--muted);
    padding: 0.25rem 0.35rem;
  }
  .icon:hover { color: var(--accent); }
  .icon.delete:hover { color: var(--expense); }
  .empty {
    text-align: center;
    padding: 2rem 0;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    font-weight: 600;
    text-decoration: underline;
  }
  .subtotal {
    display: flex;
    gap: 0.75rem;
    justify-content: flex-end;
    font-size: 0.85rem;
    margin: 0.75rem 0 0;
    padding-top: 0.6rem;
    border-top: 1px solid var(--border);
  }
  .subtotal span { font-weight: 600; }
</style>
