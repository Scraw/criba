<script lang="ts">
  import { rangeOf } from '../core/matcher'
  import { formatCount } from '../i18n'
  import type { Filter } from '../plugin'
  import { app } from '../state/app.svelte'
  import FilterEditor from './FilterEditor.svelte'
  import Sheet from './Sheet.svelte'

  let editor = $state<{ filter?: Filter } | null>(null)
  let deleting = $state<Filter | null>(null)
</script>

<div class="stack">
  <div class="row">
    <h1>{app.t('filters.title')}</h1>
    <span class="spacer"></span>
    <button class="btn primary" onclick={() => (editor = {})}>+ {app.t('common.add')}</button>
  </div>
  <p class="muted small">{app.t('filters.intro')}</p>

  {#if app.filters.length === 0}
    <p class="card muted">{app.t('filters.empty')}</p>
  {:else}
    <ul class="list">
      {#each app.filters as f (f.id)}
        {@const r = rangeOf(f.digits)}
        <li class="card item" class:paused={!f.enabled}>
          <button class="info" onclick={() => (editor = { filter: f })}>
            <span class="row">
              <span class="digits mono">{f.digits}</span>
              <span class="badge {f.enabled ? f.action : 'off'}">
                {f.enabled ? app.t(`action.${f.action}`) : app.t('filters.paused')}
              </span>
            </span>
            {#if r}
              <span class="muted small mono">
                {r.count === 1 ? app.t('filters.rangeOne', { from: r.from }) : app.t('filters.range', { from: r.from, to: r.to })}
              </span>
              {#if r.count > 1}
                <span class="muted small">{app.t('filters.count', { n: formatCount(app.locale, r.count) })}</span>
              {/if}
            {/if}
            {#if f.note}<span class="small">{f.note}</span>{/if}
          </button>
          <div class="actions">
            <label class="switch" title={app.t('filters.enabled')}>
              <input
                type="checkbox"
                role="switch"
                checked={f.enabled}
                aria-label={`${app.t('filters.enabled')} ${f.digits}`}
                onchange={(e) => app.updateFilter(f.id, { enabled: e.currentTarget.checked })}
              />
            </label>
            <button class="btn ghost small" onclick={() => (deleting = f)} aria-label={`${app.t('common.delete')} ${f.digits}`}>
              ✕
            </button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if editor}
  <FilterEditor filter={editor.filter} onclose={() => (editor = null)} />
{/if}

{#if deleting}
  {@const d = deleting}
  <Sheet title={app.t('common.delete')} onclose={() => (deleting = null)}>
    <p>{app.t('filters.deleteConfirm', { digits: d.digits })}</p>
    {#snippet footer()}
      <button class="btn ghost" onclick={() => (deleting = null)}>{app.t('common.cancel')}</button>
      <button class="btn danger" onclick={async () => { await app.deleteFilter(d.id); deleting = null }}>
        {app.t('common.delete')}
      </button>
    {/snippet}
  </Sheet>
{/if}

<style>
  .item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 0.6rem 0.6rem 0.9rem;
  }
  .item.paused .digits {
    color: var(--muted);
  }
  .info {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 0.15rem;
    text-align: left;
    background: none;
    border: 0;
    padding: 0.2rem 0;
    cursor: pointer;
  }
  .digits {
    font-size: 1.25rem;
    font-weight: 700;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 0.2rem;
  }
  .switch input {
    appearance: none;
    width: 2.75rem;
    height: 1.6rem;
    margin: 0 0.3rem;
    border-radius: 999px;
    background: var(--border);
    position: relative;
    cursor: pointer;
    transition: background 0.15s;
  }
  .switch input::after {
    content: '';
    position: absolute;
    top: 0.2rem;
    left: 0.2rem;
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 50%;
    background: var(--surface);
    transition: transform 0.15s;
  }
  .switch input:checked {
    background: var(--accent);
  }
  .switch input:checked::after {
    transform: translateX(1.15rem);
  }
</style>
