<script lang="ts">
  import { untrack } from 'svelte'
  import { rangeOf, validateFilter, type Action } from '../core/matcher'
  import { formatCount, formatNumber } from '../i18n'
  import type { Filter } from '../plugin'
  import { app } from '../state/app.svelte'
  import ActionChoice from './ActionChoice.svelte'
  import Sheet from './Sheet.svelte'

  /** Sin `filter`, crea uno nuevo. Con `filter`, edita su acción y su nota. */
  let { filter, onclose }: { filter?: Filter; onclose: () => void } = $props()

  // El editor trabaja sobre una copia del filtro tal como estaba al abrirse.
  const initial = untrack(() => filter)
  const editing = initial != null
  let digits = $state(initial?.digits ?? '')
  let action = $state<Action>(initial?.action ?? 'REJECT')
  let note = $state(initial?.note ?? '')
  let confirming = $state(false)
  let touched = $state(false)

  const others = $derived(app.filters.filter((f) => f.id !== initial?.id))
  const allow = $derived(app.allowlist.map((e) => e.number))
  const validation = $derived(validateFilter(digits, action, others, allow))
  const range = $derived(rangeOf(digits))
  const parent = $derived(
    validation.shorter.reduce<(typeof validation.shorter)[number] | null>(
      (b, f) => (b == null || f.digits.length > b.digits.length ? f : b),
      null,
    ),
  )
  const personal = $derived(validation.warnings.includes('PERSONAL_RANGE'))

  function onInput(e: Event) {
    const el = e.currentTarget as HTMLInputElement
    digits = el.value.replace(/\D/g, '').slice(0, 9)
    el.value = digits
    touched = true
  }

  async function save() {
    if (editing) {
      if (await app.updateFilter(initial!.id, { action, note })) onclose()
      return
    }
    if (!confirming) {
      confirming = true
      return
    }
    if (await app.addFilter(digits, action, note.trim())) onclose()
  }

  function warningText(w: (typeof validation.warnings)[number]): string {
    switch (w) {
      case 'REDUNDANT':
        return app.t('filters.warning.REDUNDANT', { parent: parent?.digits ?? '' })
      case 'OVERRIDES_SHORTER':
        return app.t('filters.warning.OVERRIDES_SHORTER', {
          parent: parent?.digits ?? '',
          parentAction: parent ? app.t(`action.${parent.action}`).toLowerCase() : '',
        })
      case 'CONTAINS_LONGER':
        return app.t('filters.warning.CONTAINS_LONGER', { longer: validation.longer.map((f) => f.digits).join(', ') })
      case 'ALLOWLIST_IN_RANGE':
        return app.t('filters.warning.ALLOWLIST_IN_RANGE', {
          numbers: validation.allowlisted.map(formatNumber).join(', '),
        })
      case 'PERSONAL_RANGE':
        return app.t('filters.warning.PERSONAL_RANGE')
    }
  }
</script>

<Sheet title={confirming ? app.t('confirm.title') : app.t(editing ? 'filters.edit' : 'filters.add')} {onclose}>
  {#if confirming && range}
    <p class="confirm">
      {#if range.count === 1}
        {app.t('confirm.one', { action: app.t(`confirm.verb.${action}`), from: formatNumber(range.from) })}
      {:else}
        {app.t('confirm.many', {
          action: app.t(`confirm.verb.${action}`),
          n: formatCount(app.locale, range.count),
          from: range.from,
          to: range.to,
        })}
      {/if}
    </p>
    <p class="muted small">{app.t(`kind.${range.kind}`)}</p>
    {#if personal}
      <div class="notice danger" role="alert"><strong>{app.t('filters.warning.PERSONAL_RANGE')}</strong></div>
    {/if}
  {:else}
    <div class="field">
      <label for="digits">{app.t('filters.digits')}</label>
      <input
        id="digits"
        class="input big mono"
        inputmode="numeric"
        autocomplete="off"
        maxlength="9"
        value={digits}
        oninput={onInput}
        disabled={editing}
        placeholder="400"
      />
      <span class="muted small">{app.t('filters.digitsHelp')}</span>
      {#if touched && !editing && validation.errors.length > 0}
        <span class="error-text">{app.t(`filters.error.${validation.errors[0]}`)}</span>
      {/if}
    </div>

    {#if range}
      <div class="range card">
        <span class="mono">
          {range.count === 1
            ? app.t('filters.rangeOne', { from: formatNumber(range.from) })
            : app.t('filters.range', { from: range.from, to: range.to })}
        </span>
        <span class="muted small">
          {range.count === 1
            ? app.t('filters.countOne')
            : app.t('filters.count', { n: formatCount(app.locale, range.count) })} · {app.t(`kind.${range.kind}`)}
        </span>
      </div>
    {/if}

    <div class="field">
      <span class="label">{app.t('filters.action')}</span>
      <ActionChoice bind:value={action} name="filter-action" />
    </div>

    {#if validation.errors.length === 0}
      {#each validation.warnings as w (w)}
        <div class="notice" class:danger={w === 'PERSONAL_RANGE'}>{warningText(w)}</div>
      {/each}
    {/if}

    <div class="field">
      <label for="note">{app.t('common.note')}</label>
      <input id="note" class="input" maxlength="60" bind:value={note} />
    </div>
  {/if}

  {#snippet footer()}
    <button class="btn ghost" onclick={() => (confirming ? (confirming = false) : onclose())}>
      {app.t('common.cancel')}
    </button>
    <button
      class="btn"
      class:primary={!confirming}
      class:danger={confirming}
      disabled={!editing && validation.errors.length > 0}
      onclick={save}
    >
      {confirming ? app.t(`confirm.ok.${action}`) : app.t('common.save')}
    </button>
  {/snippet}
</Sheet>

<style>
  .label {
    font-weight: 600;
    font-size: 0.9rem;
  }
  .range {
    display: grid;
    gap: 0.15rem;
    padding: 0.75rem 0.9rem;
  }
  .confirm {
    font-size: 1.1rem;
  }
</style>
