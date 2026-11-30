<script lang="ts">
  import {
    DEFAULT_CATEGORIES,
    VAT_RATES,
    WITHHOLDING_RATES,
    formatEuros,
    parseEuros,
    percentOf,
    type Entry,
    type EntryKind,
  } from "@gestionomo/core";
  import { untrack } from "svelte";
  import { api, ApiError } from "./api";

  let {
    categories = [],
    editing = null,
    onsaved,
    oncancel,
  }: {
    categories?: string[];
    /** Apunte que se está editando; null = alta de un apunte nuevo. */
    editing?: Entry | null;
    onsaved: () => void;
    oncancel: () => void;
  } = $props();

  const today = () => new Date().toISOString().slice(0, 10);

  let kind = $state<EntryKind>("expense");
  let date = $state(today());
  let counterparty = $state("");
  let description = $state("");
  let category = $state("");
  let amount = $state("");
  let vatRate = $state(21);
  let withholdingRate = $state(15);
  let deductible = $state(true);
  let file = $state<File | null>(null);
  let fileInput: HTMLInputElement;

  let errors = $state<Record<string, string>>({});
  let saving = $state(false);
  let dragging = $state(false);

  const baseCents = $derived(parseEuros(amount));
  const total = $derived.by(() => {
    if (baseCents === null) return null;
    const vat = percentOf(baseCents, vatRate);
    const withholding = kind === "income" ? percentOf(baseCents, withholdingRate) : 0;
    return baseCents + vat - withholding;
  });
  const allCategories = $derived([...new Set([...DEFAULT_CATEGORIES, ...categories])]);

  /** Adjunto que ya tenía el apunte en edición, y si el usuario ha pedido quitarlo. */
  let currentAttachment = $state<string | null>(null);
  let removeAttachment = $state(false);

  const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

  function clearFile() {
    file = null;
    if (fileInput) fileInput.value = "";
  }

  function fillFrom(e: Entry) {
    kind = e.kind;
    date = e.date;
    counterparty = e.counterparty;
    description = e.description;
    category = e.kind === "expense" ? e.category : "";
    amount = centsToInput(e.baseCents);
    vatRate = e.vatRate;
    withholdingRate = e.kind === "income" ? e.withholdingRate : 15;
    deductible = e.deductible;
    currentAttachment = e.attachment;
    removeAttachment = false;
    errors = {};
    clearFile();
  }

  function resetForNew() {
    counterparty = description = amount = "";
    currentAttachment = null;
    removeAttachment = false;
    errors = {};
    clearFile();
  }

  // Al elegir un apunte para editar (o cancelar), se rellena o se limpia el formulario.
  $effect(() => {
    const e = editing;
    untrack(() => (e ? fillFrom(e) : resetForNew()));
  });

  function pickFile(f: File | undefined | null) {
    file = f ?? null;
    if (file) removeAttachment = false;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    errors = {};
    if (baseCents === null) {
      errors = { baseCents: "Escribe un importe válido, por ejemplo 12,50." };
      return;
    }

    const form = new FormData();
    form.set("kind", kind);
    form.set("date", date);
    form.set("counterparty", counterparty);
    form.set("description", description);
    form.set("category", kind === "income" ? "Ingresos" : category);
    form.set("baseCents", String(baseCents));
    form.set("vatRate", String(vatRate));
    form.set("withholdingRate", String(kind === "income" ? withholdingRate : 0));
    form.set("deductible", String(deductible));
    if (file) form.set("attachment", file);
    if (removeAttachment) form.set("removeAttachment", "true");

    saving = true;
    try {
      if (editing) await api.updateEntry(editing.id, form);
      else await api.createEntry(form);
      resetForNew();
      onsaved();
    } catch (e) {
      errors = e instanceof ApiError ? e.errors : { general: "No se ha podido guardar." };
    } finally {
      saving = false;
    }
  }
</script>

<form class="card" class:editing={editing !== null} onsubmit={submit}>
  {#if editing}
    <div class="edit-banner">
      <span>✏️ Editando <strong>{editing.counterparty}</strong></span>
      <button type="button" class="link" onclick={oncancel}>Cancelar</button>
    </div>
  {/if}

  <div class="tabs" role="radiogroup" aria-label="Tipo de apunte">
    <button type="button" role="radio" aria-checked={kind === "expense"} class:active={kind === "expense"} onclick={() => (kind = "expense")}>
      Gasto
    </button>
    <button type="button" role="radio" aria-checked={kind === "income"} class:active={kind === "income"} onclick={() => (kind = "income")}>
      Ingreso
    </button>
  </div>

  <div class="row">
    <label>
      Fecha
      <input type="date" bind:value={date} required />
      {#if errors.date}<span class="error">{errors.date}</span>{/if}
    </label>
    <label>
      Base imponible (€)
      <input inputmode="decimal" placeholder="0,00" bind:value={amount} required />
      {#if errors.baseCents}<span class="error">{errors.baseCents}</span>{/if}
    </label>
  </div>

  <label>
    {kind === "income" ? "Cliente" : "Proveedor"}
    <input placeholder={kind === "income" ? "Nombre del cliente" : "Amazon, Repsol, tu coworking…"} bind:value={counterparty} required />
    {#if errors.counterparty}<span class="error">{errors.counterparty}</span>{/if}
  </label>

  <label>
    <span>Concepto <span class="muted">(opcional)</span></span>
    <input bind:value={description} />
  </label>

  <div class="row">
    <label>
      IVA
      <select bind:value={vatRate}>
        {#each VAT_RATES as rate (rate)}<option value={rate}>{rate} %</option>{/each}
      </select>
    </label>

    {#if kind === "income"}
      <label>
        Retención IRPF
        <select bind:value={withholdingRate}>
          {#each WITHHOLDING_RATES as rate (rate)}<option value={rate}>{rate} %</option>{/each}
        </select>
      </label>
    {:else}
      <label>
        Categoría
        <input list="categories" bind:value={category} placeholder="Elige o escribe" />
        <datalist id="categories">
          {#each allCategories as c (c)}<option value={c}></option>{/each}
        </datalist>
      </label>
    {/if}
  </div>

  {#if kind === "expense"}
    <label class="check">
      <input type="checkbox" bind:checked={deductible} />
      Gasto deducible para mi actividad
    </label>
  {/if}

  <label
    class="drop"
    class:dragging
    ondragover={(e) => { e.preventDefault(); dragging = true; }}
    ondragleave={() => (dragging = false)}
    ondrop={(e) => { e.preventDefault(); dragging = false; pickFile(e.dataTransfer?.files[0]); }}
  >
    <input
      bind:this={fileInput}
      type="file"
      accept=".pdf,.jpg,.jpeg,.png,.webp,.heic"
      onchange={(e) => pickFile(e.currentTarget.files?.[0])}
    />
    {#if file}
      📎 <strong>{file.name}</strong>
      {#if currentAttachment}<span class="muted">(sustituirá al actual)</span>{/if}
    {:else if currentAttachment && !removeAttachment}
      📄 Arrastra aquí otro archivo para sustituir el actual
    {:else}
      📄 Arrastra aquí el ticket o la factura <span class="muted">(PDF o imagen)</span>
    {/if}
  </label>
  {#if currentAttachment && !file}
    <div class="current-attachment">
      {#if removeAttachment}
        <span class="muted">El adjunto se quitará al guardar.</span>
        <button type="button" class="link" onclick={() => (removeAttachment = false)}>Deshacer</button>
      {:else}
        <a href={api.attachmentUrl(currentAttachment)} target="_blank" rel="noopener">📎 Ver adjunto actual</a>
        <button type="button" class="link danger" onclick={() => (removeAttachment = true)}>Quitar</button>
      {/if}
    </div>
  {/if}
  {#if errors.attachment}<span class="error">{errors.attachment}</span>{/if}

  <div class="footer">
    <span class="muted num">
      {#if total !== null}Total {kind === "income" && withholdingRate > 0 ? "a cobrar" : "factura"}: <strong>{formatEuros(total)}</strong>{/if}
    </span>
    <button class="primary" disabled={saving}>
      {saving ? "Guardando…" : editing ? "Guardar cambios" : "Guardar"}
    </button>
  </div>
  {#if errors.general}<p class="error">{errors.general}</p>{/if}
</form>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    font-size: 0.88rem;
    font-weight: 500;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }
  .tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--bg);
    border-radius: 10px;
    padding: 4px;
    border: 1px solid var(--border);
  }
  .tabs button {
    border: none;
    background: transparent;
    font-weight: 600;
    color: var(--muted);
  }
  .tabs button.active {
    background: var(--surface);
    color: var(--text);
    box-shadow: var(--shadow);
  }
  .check {
    flex-direction: row;
    align-items: center;
    font-weight: 400;
  }
  .check input { width: auto; }
  .drop {
    display: block;
    border: 1.5px dashed var(--border);
    border-radius: 10px;
    padding: 1rem;
    text-align: center;
    font-weight: 400;
    cursor: pointer;
  }
  .drop.dragging {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .drop input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
  .footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  form.editing {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }
  .edit-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--accent-soft);
    border-radius: 8px;
    padding: 0.5rem 0.75rem;
    font-size: 0.9rem;
  }
  .current-attachment {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    font-size: 0.85rem;
    margin-top: -0.4rem;
  }
  .current-attachment a {
    color: var(--accent);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    font-weight: 600;
    text-decoration: underline;
  }
  .link.danger {
    color: var(--expense);
  }
  .error {
    color: var(--expense);
    font-size: 0.8rem;
    font-weight: 400;
    margin: 0;
  }
</style>
