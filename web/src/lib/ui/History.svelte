<script lang="ts">
  import { formatDay } from '../i18n'
  import { Criba, type HistoryEntry } from '../plugin'
  import { app } from '../state/app.svelte'
  import HistoryItem from './HistoryItem.svelte'
  import Sheet from './Sheet.svelte'

  const PAGE = 50

  let entries = $state<HistoryEntry[]>([])
  let more = $state(false)
  let selecting = $state(false)
  let selected = $state<Set<number>>(new Set())
  let dialog = $state<'selected' | 'range' | 'all' | null>(null)
  let resetCounter = $state(false)
  let from = $state('')
  let to = $state('')
  let message = $state('')

  async function load(reset: boolean) {
    await app.run(async () => {
      const beforeId = reset ? undefined : entries.at(-1)?.id
      const page = (await Criba.listHistory({ limit: PAGE, beforeId })).entries
      entries = reset ? page : [...entries, ...page]
      more = page.length === PAGE
    })
  }

  $effect(() => {
    void app.historyVersion
    void load(true)
  })

  function dayKey(ms: number): string {
    const d = new Date(ms)
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  }

  function dayLabel(ms: number): string {
    const today = new Date()
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
    if (dayKey(ms) === dayKey(today.getTime())) return app.t('history.today')
    if (dayKey(ms) === dayKey(yesterday.getTime())) return app.t('history.yesterday')
    return formatDay(app.locale, ms)
  }

  const groups = $derived.by(() => {
    const out: { key: string; label: string; items: HistoryEntry[] }[] = []
    for (const e of entries) {
      const key = dayKey(e.time)
      if (out.at(-1)?.key !== key) out.push({ key, label: dayLabel(e.time), items: [] })
      out.at(-1)!.items.push(e)
    }
    return out
  })

  function toggle(id: number) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    selected = next
  }

  function stopSelecting() {
    selecting = false
    selected = new Set()
  }

  function localDayStart(value: string): number {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d).getTime()
  }

  async function confirm() {
    const kind = dialog
    let deleted = 0
    const ok = await app.run(async () => {
      if (kind === 'selected') {
        deleted = (await Criba.deleteHistoryEntries({ ids: [...selected] })).deleted
      } else if (kind === 'range') {
        // "Hasta" es inclusivo: se borra hasta el comienzo del día siguiente.
        deleted = (await Criba.deleteHistoryBetween({ from: localDayStart(from), to: localDayStart(to) + 86_400_000 }))
          .deleted
      } else if (kind === 'all') {
        deleted = entries.length
        await Criba.clearHistory({ resetCounter })
      }
    })
    dialog = null
    stopSelecting()
    if (ok) {
      message = kind === 'all' ? '' : app.t('history.deleted', { n: deleted })
      await app.refreshHistorySummary()
    }
  }

  const rangeValid = $derived(from !== '' && to !== '' && from <= to)
</script>

<div class="stack">
  <div class="row">
    <h1>{app.t('history.title')}</h1>
    <span class="spacer"></span>
    {#if entries.length > 0}
      {#if selecting}
        <button class="btn ghost" onclick={stopSelecting}>{app.t('common.cancel')}</button>
      {:else}
        <button class="btn" onclick={() => (selecting = true)}>{app.t('history.select')}</button>
      {/if}
    {/if}
  </div>

  {#if message}<p class="notice info" role="status">{message}</p>{/if}

  {#if entries.length === 0}
    <p class="card muted">{app.t('history.empty')}</p>
  {:else}
    {#if selecting}
      <div class="toolbar card">
        <span class="small">{app.t('history.selected', { n: selected.size })}</span>
        <span class="spacer"></span>
        <button class="btn danger" disabled={selected.size === 0} onclick={() => (dialog = 'selected')}>
          {app.t('history.deleteSelected')}
        </button>
      </div>
    {:else}
      <div class="row wrap">
        <button class="btn" onclick={() => { from = ''; to = ''; dialog = 'range' }}>{app.t('history.deleteRange')}</button>
        <button class="btn" onclick={() => { resetCounter = false; dialog = 'all' }}>{app.t('history.deleteAll')}</button>
      </div>
    {/if}

    {#each groups as g (g.key)}
      <section class="stack day">
        <h3 class="muted">{g.label}</h3>
        <ul class="list">
          {#each g.items as entry (entry.id)}
            <li class="card item">
              {#if selecting}
                <input
                  type="checkbox"
                  checked={selected.has(entry.id)}
                  onchange={() => toggle(entry.id)}
                  aria-label={entry.number || app.t('history.hidden')}
                />
              {/if}
              <HistoryItem {entry} />
            </li>
          {/each}
        </ul>
      </section>
    {/each}

    {#if more}
      <button class="btn" onclick={() => load(false)}>{app.t('history.loadMore')}</button>
    {/if}
  {/if}
</div>

{#if dialog}
  <Sheet title={dialog === 'range' ? app.t('history.deleteRange') : app.t('common.delete')} onclose={() => (dialog = null)}>
    {#if dialog === 'selected'}
      <p>{app.t('history.selectedConfirm', { n: selected.size })}</p>
    {:else if dialog === 'range'}
      <div class="row wrap">
        <div class="field grow">
          <label for="h-from">{app.t('history.rangeFrom')}</label>
          <input id="h-from" class="input" type="date" bind:value={from} />
        </div>
        <div class="field grow">
          <label for="h-to">{app.t('history.rangeTo')}</label>
          <input id="h-to" class="input" type="date" bind:value={to} />
        </div>
      </div>
      <p class="muted small">{app.t('history.rangeConfirm')}</p>
    {:else}
      <p>{app.t('history.allConfirm')}</p>
      <label class="row">
        <input type="checkbox" bind:checked={resetCounter} />
        {app.t('history.resetCounter')}
      </label>
    {/if}
    {#snippet footer()}
      <button class="btn ghost" onclick={() => (dialog = null)}>{app.t('common.cancel')}</button>
      <button class="btn danger" disabled={dialog === 'range' && !rangeValid} onclick={confirm}>
        {app.t('common.delete')}
      </button>
    {/snippet}
  </Sheet>
{/if}

<style>
  .wrap {
    flex-wrap: wrap;
  }
  .grow {
    flex: 1;
    min-width: 9rem;
  }
  .toolbar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.5rem 0.5rem 0.9rem;
    position: sticky;
    top: 0.5rem;
    z-index: 5;
  }
  .day {
    gap: 0.5rem;
  }
  .day h3 {
    font-size: 0.85rem;
  }
  /* Solo la primera letra: en español los meses y días van en minúscula. */
  .day h3::first-letter {
    text-transform: uppercase;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.65rem 0.9rem;
  }
</style>
