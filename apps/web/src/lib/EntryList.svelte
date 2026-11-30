<script lang="ts">
  import { formatEuros, type Entry } from "@calderilla/core";
  import { api } from "./api";

  let { entries, ondeleted }: { entries: Entry[]; ondeleted: () => void } = $props();

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "short" });

  async function remove(entry: Entry) {
    if (!confirm(`¿Borrar el apunte de ${entry.counterparty}? No se puede deshacer.`)) return;
    await api.deleteEntry(entry.id);
    ondeleted();
  }
</script>

<section class="card">
  <h2>Apuntes del trimestre</h2>

  {#if entries.length === 0}
    <p class="empty muted">Todavía no hay nada aquí. Añade tu primer gasto o ingreso. 🪙</p>
  {:else}
    <ul>
      {#each entries as e (e.id)}
        <li>
          <span class="date muted num">{fmtDate(e.date)}</span>
          <span class="who">
            <strong>{e.counterparty}</strong>
            <small class="muted">
              {e.category}{e.description ? ` · ${e.description}` : ""}{e.kind === "expense" && !e.deductible ? " · no deducible" : ""}
            </small>
          </span>
          {#if e.attachment}
            <a href={api.attachmentUrl(e.attachment)} target="_blank" rel="noopener" title="Ver adjunto">📎</a>
          {:else}
            <span></span>
          {/if}
          <span class="amount num" class:income={e.kind === "income"} class:expense={e.kind === "expense"}>
            {e.kind === "income" ? "+" : "−"}{formatEuros(e.baseCents)}
          </span>
          <button class="delete" title="Borrar" aria-label="Borrar apunte" onclick={() => remove(e)}>✕</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  h2 {
    font-size: 1rem;
    margin-bottom: 0.75rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: 4rem 1fr 1.5rem auto 2rem;
    align-items: center;
    gap: 0.6rem;
    padding: 0.6rem 0;
    border-top: 1px solid var(--border);
  }
  .who {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .who strong, .who small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  a { text-decoration: none; }
  .amount { font-weight: 600; }
  .income { color: var(--income); }
  .expense { color: var(--expense); }
  .delete {
    border: none;
    background: none;
    color: var(--muted);
    padding: 0.25rem;
  }
  .delete:hover { color: var(--expense); }
  .empty {
    text-align: center;
    padding: 2rem 0;
  }
</style>
