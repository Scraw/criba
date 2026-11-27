<script lang="ts">
  import { decide, type Decision } from '../core/matcher'
  import { Criba } from '../plugin'
  import { app } from '../state/app.svelte'

  let input = $state('')
  let hidden = $state(false)
  let result = $state<(Decision & { noRole: boolean }) | null>(null)

  async function run() {
    const raw = hidden ? null : input
    if (app.demo) {
      await app.run(async () => {
        const d = await Criba.simulateIncomingCall({ rawNumber: raw })
        const noRole = !app.screening.roleHeld
        result = { ...d, noRole }
        await app.refreshHistorySummary()
      })
    } else {
      const d = decide(
        raw,
        app.filters,
        app.allowlist.map((e) => e.number),
        app.settings.hiddenAction,
      )
      result = { ...d, noRole: false }
    }
  }
</script>

<section class="card stack">
  <div>
    <h2>{app.t(app.demo ? 'test.titleDemo' : 'test.title')}</h2>
    <p class="muted small">{app.t(app.demo ? 'test.bodyDemo' : 'test.body')}</p>
  </div>
  <form class="row" onsubmit={(e) => { e.preventDefault(); void run() }}>
    <input
      class="input mono"
      inputmode="tel"
      autocomplete="off"
      placeholder={app.t('test.placeholder')}
      bind:value={input}
      disabled={hidden}
      aria-label={app.t('test.placeholder')}
    />
    <button class="btn primary" type="submit" disabled={!hidden && input.trim() === ''}>
      {app.t(app.demo ? 'test.call' : 'test.check')}
    </button>
  </form>
  <label class="row small">
    <input type="checkbox" bind:checked={hidden} />
    {app.t('test.hidden')}
  </label>
  {#if result}
    {@const verdict = result.noRole ? 'ALLOW' : result.verdict}
    <div class="result {verdict}" role="status">
      <strong>{app.t(`${app.demo ? 'test.resultDemo' : 'test.result'}.${verdict}`)}</strong>
      <span class="small">
        {result.noRole && result.verdict !== 'ALLOW'
          ? app.t('test.reason.NO_ROLE')
          : app.t(`test.reason.${result.reason}`, { filter: result.filter ?? '' })}
      </span>
    </div>
  {/if}
</section>

<style>
  form .input {
    flex: 1;
    min-width: 0;
  }
  .result {
    display: grid;
    gap: 0.2rem;
    border-radius: 10px;
    padding: 0.7rem 0.85rem;
    background: var(--accent-soft);
  }
  .result.REJECT {
    background: var(--reject-soft);
  }
  .result.SILENCE {
    background: var(--silence-soft);
  }
</style>
