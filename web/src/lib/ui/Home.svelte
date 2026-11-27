<script lang="ts">
  import { formatCount, formatDate } from '../i18n'
  import { app } from '../state/app.svelte'
  import HistoryItem from './HistoryItem.svelte'
  import TestNumber from './TestNumber.svelte'

  const activeFilters = $derived(app.filters.filter((f) => f.enabled).length)
</script>

<div class="stack">
  <section class="card status" class:on={app.screening.roleHeld}>
    <div class="row">
      <span class="dot" aria-hidden="true"></span>
      <h2>{app.t(app.screening.roleHeld ? 'home.statusOn' : 'home.statusOff')}</h2>
    </div>
    {#if !app.screening.roleAvailable}
      <p class="muted small">{app.t('home.statusUnavailable')}</p>
    {:else if !app.screening.roleHeld}
      <p class="muted small">{app.t('home.statusOffBody')}</p>
      <button class="btn primary" onclick={app.requestRole}>{app.t('home.activate')}</button>
    {:else}
      <p class="muted small">{app.t('home.filtersActive', { n: activeFilters })}</p>
    {/if}
  </section>

  <section class="card counter">
    <span class="big mono">{formatCount(app.locale, app.counter.total)}</span>
    <span class="muted small">
      {app.counter.total === 1
        ? app.t('home.counterOne', { date: formatDate(app.locale, app.counter.since) })
        : app.t('home.counter', { date: formatDate(app.locale, app.counter.since) })}
    </span>
  </section>

  <section class="card stack">
    <h2>{app.t('home.recent')}</h2>
    {#if app.recent.length === 0}
      <p class="muted small">{app.t('home.recentEmpty')}</p>
    {:else}
      <ul class="list">
        {#each app.recent as entry (entry.id)}
          <li><HistoryItem {entry} showDate /></li>
        {/each}
      </ul>
      <button class="btn" onclick={() => (app.tab = 'history')}>{app.t('home.seeAll')}</button>
    {/if}
  </section>

  <TestNumber />
</div>

<style>
  .status {
    display: grid;
    gap: 0.6rem;
    justify-items: start;
  }
  .dot {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 50%;
    background: var(--reject);
  }
  .status.on .dot {
    background: var(--accent);
  }
  .counter {
    display: grid;
    gap: 0.1rem;
  }
  .big {
    font-size: 2.4rem;
    font-weight: 700;
    line-height: 1.1;
  }
</style>
