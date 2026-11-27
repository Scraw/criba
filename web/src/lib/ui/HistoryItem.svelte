<script lang="ts">
  import { formatDate, formatNumber, formatTime } from '../i18n'
  import type { HistoryEntry } from '../plugin'
  import { app } from '../state/app.svelte'

  let { entry, showDate = false }: { entry: HistoryEntry; showDate?: boolean } = $props()
</script>

<div class="item">
  <div class="main">
    <span class="number mono">{entry.reason === 'HIDDEN' ? app.t('history.hidden') : formatNumber(entry.number)}</span>
    <span class="muted small">
      {entry.reason === 'HIDDEN' ? app.t('history.byHidden') : app.t('history.byFilter', { filter: entry.filter })}
    </span>
  </div>
  <div class="side">
    <span class="badge {entry.action}">{app.t(`action.${entry.action}.past`)}</span>
    <span class="muted small mono">
      {showDate ? `${formatDate(app.locale, entry.time)} ` : ''}{formatTime(app.locale, entry.time)}
    </span>
  </div>
</div>

<style>
  .item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex: 1;
    min-width: 0;
  }
  .main {
    display: grid;
    flex: 1;
    min-width: 0;
  }
  .number {
    font-weight: 600;
  }
  .side {
    display: grid;
    justify-items: end;
    gap: 0.15rem;
    text-align: right;
  }
</style>
