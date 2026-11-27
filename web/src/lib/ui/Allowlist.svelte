<script lang="ts">
  import { validateAllowlistEntry } from '../core/matcher'
  import { formatNumber } from '../i18n'
  import type { AllowEntry } from '../plugin'
  import { app } from '../state/app.svelte'
  import Sheet from './Sheet.svelte'

  let adding = $state(false)
  let input = $state('')
  let note = $state('')
  let touched = $state(false)
  let deleting = $state<AllowEntry | null>(null)

  const validation = $derived(validateAllowlistEntry(input, app.allowlist.map((e) => e.number)))

  function coveringFilter(n: string): string | null {
    let best: string | null = null
    for (const f of app.filters) if (n.startsWith(f.digits) && (!best || f.digits.length > best.length)) best = f.digits
    return best
  }

  function open() {
    input = ''
    note = ''
    touched = false
    adding = true
  }

  async function save() {
    if (validation.number && validation.errors.length === 0 && (await app.addAllow(validation.number, note.trim()))) {
      adding = false
    }
  }
</script>

<div class="stack">
  <div class="row">
    <h1>{app.t('allow.title')}</h1>
    <span class="spacer"></span>
    <button class="btn primary" onclick={open}>+ {app.t('common.add')}</button>
  </div>
  <p class="muted small">{app.t('allow.intro')}</p>
  <div class="notice info">{app.t('allow.contacts')}</div>

  {#if app.allowlist.length === 0}
    <p class="card muted">{app.t('allow.empty')}</p>
  {:else}
    <ul class="list">
      {#each app.allowlist as e (e.id)}
        {@const cover = coveringFilter(e.number)}
        <li class="card item">
          <div class="info">
            <span class="number mono">{formatNumber(e.number)}</span>
            {#if e.note}<span class="small">{e.note}</span>{/if}
            {#if cover}<span class="muted small">{app.t('allow.coveredBy', { filter: cover })}</span>{/if}
          </div>
          <button class="btn ghost" onclick={() => (deleting = e)} aria-label={`${app.t('common.delete')} ${e.number}`}>✕</button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if adding}
  <Sheet title={app.t('allow.add')} onclose={() => (adding = false)}>
    <div class="field">
      <label for="allow-number">{app.t('allow.number')}</label>
      <input
        id="allow-number"
        class="input big mono"
        inputmode="tel"
        autocomplete="off"
        bind:value={input}
        oninput={() => (touched = true)}
        placeholder="400 123 456"
      />
      <span class="muted small">{app.t('allow.numberHelp')}</span>
      {#if touched && validation.errors.length > 0}
        <span class="error-text">{app.t(`allow.error.${validation.errors[0]}`)}</span>
      {/if}
    </div>
    <div class="field">
      <label for="allow-note">{app.t('common.note')}</label>
      <input id="allow-note" class="input" maxlength="60" bind:value={note} />
    </div>
    {#snippet footer()}
      <button class="btn ghost" onclick={() => (adding = false)}>{app.t('common.cancel')}</button>
      <button class="btn primary" disabled={validation.errors.length > 0} onclick={save}>{app.t('common.save')}</button>
    {/snippet}
  </Sheet>
{/if}

{#if deleting}
  {@const d = deleting}
  <Sheet title={app.t('common.delete')} onclose={() => (deleting = null)}>
    <p>{app.t('allow.deleteConfirm', { number: formatNumber(d.number) })}</p>
    {#snippet footer()}
      <button class="btn ghost" onclick={() => (deleting = null)}>{app.t('common.cancel')}</button>
      <button class="btn danger" onclick={async () => { await app.deleteAllow(d.id); deleting = null }}>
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
  .info {
    flex: 1;
    display: grid;
    gap: 0.1rem;
  }
  .number {
    font-size: 1.15rem;
    font-weight: 700;
  }
</style>
