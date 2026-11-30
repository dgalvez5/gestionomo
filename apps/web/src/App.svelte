<script lang="ts">
  import { quarterLabel, quarterOf, type Entry, type Quarter, type QuarterSummary } from "@gestionomo/core";
  import { api } from "./lib/api";
  import EntryForm from "./lib/EntryForm.svelte";
  import EntryList from "./lib/EntryList.svelte";
  import SummaryCards from "./lib/SummaryCards.svelte";

  let quarter = $state<Quarter>(quarterOf(new Date().toISOString().slice(0, 10)));
  let entries = $state<Entry[]>([]);
  let summary = $state<QuarterSummary | null>(null);
  let categories = $state<string[]>([]);
  let loadError = $state(false);

  async function load() {
    try {
      [entries, summary, categories] = await Promise.all([
        api.listEntries(quarter),
        api.summary(quarter),
        api.categories(),
      ]);
      loadError = false;
    } catch {
      loadError = true;
    }
  }

  function move(step: -1 | 1) {
    let { year, quarter: q } = quarter;
    q += step;
    if (q < 1) { q = 4; year--; }
    if (q > 4) { q = 1; year++; }
    quarter = { year, quarter: q as Quarter["quarter"] };
  }

  $effect(() => {
    // Recarga cada vez que cambia el trimestre.
    void quarter;
    load();
  });
</script>

<header>
  <div class="brand">
    <img src="/favicon.svg" alt="" width="42" height="42" />
    <h1>Gestionomo</h1>
  </div>
  <div class="actions">
    <nav class="quarter" aria-label="Trimestre">
      <button onclick={() => move(-1)} aria-label="Trimestre anterior">‹</button>
      <strong class="num">{quarterLabel(quarter)}</strong>
      <button onclick={() => move(1)} aria-label="Trimestre siguiente">›</button>
    </nav>
    <a
      class="export"
      href={api.exportUrl(quarter)}
      download
      title="Descarga un ZIP con el Excel del trimestre y todos los justificantes"
    >
      📦 Exportar para el gestor
    </a>
  </div>
</header>

<main>
  {#if loadError}
    <p class="card error">No se puede conectar con el servidor local. ¿Está arrancado con <code>pnpm dev</code>?</p>
  {/if}

  {#if summary}
    <SummaryCards {summary} />
  {/if}

  <div class="columns">
    <EntryForm {categories} onsaved={load} />
    <EntryList {entries} ondeleted={load} />
  </div>
</main>

<footer class="muted">
  Tus datos se guardan solo en este ordenador. · Gestionomo es software libre (AGPL-3.0).
</footer>

<style>
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: 1100px;
    margin: 0 auto;
    padding: 1.25rem 1.25rem 0.5rem;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  h1 {
    font-size: 1.35rem;
    letter-spacing: -0.01em;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .export {
    background: var(--accent);
    color: #fff;
    font-weight: 600;
    text-decoration: none;
    padding: 0.5rem 0.9rem;
    border-radius: 8px;
    white-space: nowrap;
  }
  .export:hover { filter: brightness(1.08); }
  .quarter {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .quarter button {
    padding: 0.25rem 0.7rem;
    font-size: 1.1rem;
  }
  .quarter strong {
    min-width: 6.5rem;
    text-align: center;
  }
  main {
    max-width: 1100px;
    margin: 0 auto;
    padding: 1rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .columns {
    display: grid;
    grid-template-columns: minmax(300px, 400px) 1fr;
    gap: 1.25rem;
    align-items: start;
  }
  @media (max-width: 800px) {
    .columns { grid-template-columns: 1fr; }
  }
  .error {
    color: var(--expense);
    margin: 0;
  }
  footer {
    text-align: center;
    font-size: 0.8rem;
    padding: 2rem 1rem;
  }
</style>
