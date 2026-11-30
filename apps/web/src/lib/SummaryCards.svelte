<script lang="ts">
  import { filingDeadline, formatEuros, type QuarterSummary } from "@gestionomo/core";

  let { summary }: { summary: QuarterSummary } = $props();

  const deadline = $derived(
    new Date(filingDeadline(summary.quarter)).toLocaleDateString("es-ES", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  );
</script>

<section class="grid">
  <div class="card">
    <span class="label">Ingresos (base)</span>
    <strong class="num income">{formatEuros(summary.incomeBaseCents)}</strong>
  </div>
  <div class="card">
    <span class="label">Gastos deducibles (base)</span>
    <strong class="num expense">{formatEuros(summary.expenseBaseCents)}</strong>
  </div>
  <div class="card">
    <span class="label">Rendimiento neto</span>
    <strong class="num">{formatEuros(summary.netIncomeCents)}</strong>
  </div>
  <div class="card highlight">
    <span class="label">Modelo 303 · IVA</span>
    <strong class="num">{formatEuros(summary.modelo303Cents)}</strong>
    <small class="muted">
      {formatEuros(summary.vatOutputCents)} repercutido − {formatEuros(summary.vatInputCents)} soportado
    </small>
  </div>
  <div class="card highlight">
    <span class="label">Modelo 130 · IRPF</span>
    <strong class="num">{formatEuros(summary.modelo130Cents)}</strong>
    <small class="muted">20 % del acumulado − retenciones − pagos previos</small>
  </div>
</section>

<p class="note muted">
  Plazo habitual de presentación: <strong>{deadline}</strong>. Cifras orientativas, no son asesoramiento
  fiscal: revísalas con tu gestor.
</p>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 0.75rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 1rem;
  }
  .label {
    font-size: 0.8rem;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .card strong {
    font-size: 1.45rem;
  }
  .highlight {
    background: var(--accent-soft);
    border-color: transparent;
  }
  small {
    font-size: 0.78rem;
  }
  .income { color: var(--income); }
  .expense { color: var(--expense); }
  .note {
    font-size: 0.85rem;
    margin: 0.75rem 0 0;
  }
</style>
