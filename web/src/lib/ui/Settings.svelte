<script lang="ts">
  import type { HiddenAction } from '../core/matcher'
  import type { Language, Theme } from '../plugin'
  import { app } from '../state/app.svelte'

  const hiddenOptions: HiddenAction[] = ['OFF', 'REJECT', 'SILENCE']
  const languages: Language[] = ['SYSTEM', 'ES', 'EN']
  const themes: Theme[] = ['SYSTEM', 'LIGHT', 'DARK']
  const DONATE_URL = 'https://liberapay.com/scrawny/donate'
  const SOURCE_URL = 'https://github.com/Scraw/criba'

  function hiddenLabel(o: HiddenAction): string {
    return o === 'OFF' ? app.t('settings.hidden.OFF') : app.t(`action.${o}`)
  }
</script>

<div class="stack">
  <h1>{app.t('settings.title')}</h1>

  <section class="card stack">
    <h2>{app.t('settings.hidden')}</h2>
    <p class="muted small">{app.t('settings.hiddenHelp')}</p>
    <div class="segmented" role="radiogroup" aria-label={app.t('settings.hidden')}>
      {#each hiddenOptions as o (o)}
        <button
          role="radio"
          aria-checked={app.settings.hiddenAction === o}
          class:active={app.settings.hiddenAction === o}
          onclick={() => app.updateSettings({ hiddenAction: o })}>{hiddenLabel(o)}</button
        >
      {/each}
    </div>
  </section>

  <section class="card stack">
    <h2>{app.t('settings.language')}</h2>
    <div class="segmented" role="radiogroup" aria-label={app.t('settings.language')}>
      {#each languages as o (o)}
        <button
          role="radio"
          aria-checked={app.settings.language === o}
          class:active={app.settings.language === o}
          onclick={() => app.updateSettings({ language: o })}>{app.t(`settings.language.${o}`)}</button
        >
      {/each}
    </div>
  </section>

  <section class="card stack">
    <h2>{app.t('settings.theme')}</h2>
    <div class="segmented" role="radiogroup" aria-label={app.t('settings.theme')}>
      {#each themes as o (o)}
        <button
          role="radio"
          aria-checked={app.settings.theme === o}
          class:active={app.settings.theme === o}
          onclick={() => app.updateSettings({ theme: o })}>{app.t(`settings.theme.${o}`)}</button
        >
      {/each}
    </div>
  </section>

  <section class="card stack">
    <h2>{app.t('settings.about')}</h2>
    <p class="small">{app.t('settings.aboutBody', { version: __APP_VERSION__ })}</p>
    <p class="small muted">{app.t('settings.tip')}</p>
    <!-- Enlace normal en lugar del script de Liberapay: la app no tiene permiso de internet
         y no carga código externo. Android lo abre en el navegador del teléfono. -->
    <a class="donate" href={DONATE_URL} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.5 3 5 6.4 5c2 0 3.6 1.2 4.4 2.6h2.4C14 6.2 15.6 5 17.6 5 21 5 23.1 8.5 21.6 11.8 19.5 16.4 12 21 12 21z" />
      </svg>
      {app.t('settings.tipButton')}
    </a>
    <a class="source small" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
      {app.t('settings.source')}: github.com/Scraw/criba
    </a>
  </section>
</div>

<style>
  .donate {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 48px;
    padding: 0 1.2rem 0 0.9rem;
    border-radius: 12px;
    background: #f6c915;
    color: #1a1a1a;
    font-weight: 700;
    text-decoration: none;
  }
  .donate svg {
    width: 1.3rem;
    height: 1.3rem;
  }
  .source {
    justify-self: start;
    color: var(--accent);
    word-break: break-word;
  }
  .segmented {
    display: flex;
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 3px;
    background: var(--surface-2);
  }
  .segmented button {
    flex: 1;
    min-height: 40px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
    font-weight: 600;
    font-size: 0.9rem;
    padding: 0 0.4rem;
  }
  .segmented button.active {
    background: var(--surface);
    color: var(--accent);
    box-shadow: var(--shadow);
  }
</style>
