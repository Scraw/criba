<script lang="ts">
  import { SystemBars, SystemBarsStyle } from '@capacitor/core'
  import { app, type Tab } from './lib/state/app.svelte'
  import Allowlist from './lib/ui/Allowlist.svelte'
  import Filters from './lib/ui/Filters.svelte'
  import History from './lib/ui/History.svelte'
  import Home from './lib/ui/Home.svelte'
  import Onboarding from './lib/ui/Onboarding.svelte'
  import Settings from './lib/ui/Settings.svelte'

  const tabs: { id: Tab; icon: string }[] = [
    { id: 'home', icon: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z' },
    { id: 'filters', icon: 'M3 5h18l-7 8v6l-4 2v-8z' },
    { id: 'allowlist', icon: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z' },
    { id: 'history', icon: 'M13 3a9 9 0 1 0 9 9h-2a7 7 0 1 1-7-7zm-1 4v6l5 3 .8-1.3-4.3-2.5V7z' },
    {
      id: 'settings',
      icon: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
    },
  ]

  let onboardingDismissed = $state(false)
  const showOnboarding = $derived(
    app.ready && !onboardingDismissed && !app.settings.onboardingDone && app.screening.roleAvailable && !app.screening.roleHeld,
  )

  $effect(() => {
    const root = document.documentElement
    if (app.settings.theme === 'SYSTEM') delete root.dataset.theme
    else root.dataset.theme = app.settings.theme.toLowerCase()
    root.lang = app.locale
    if (!app.demo) {
      const style =
        app.settings.theme === 'DARK'
          ? SystemBarsStyle.Dark
          : app.settings.theme === 'LIGHT'
            ? SystemBarsStyle.Light
            : SystemBarsStyle.Default
      void SystemBars.setStyle({ style }).catch(() => {})
    }
  })

  function closeOnboarding() {
    onboardingDismissed = true
    void app.updateSettings({ onboardingDone: true })
  }

  void app.init()
</script>

<div class="shell">
  {#if app.demo}
    <div class="demo" role="note">{app.t('demo.banner')}</div>
  {/if}

  <main>
    {#if !app.ready}
      <p class="muted">{app.t('common.loading')}</p>
    {:else if app.tab === 'home'}
      <Home />
    {:else if app.tab === 'filters'}
      <Filters />
    {:else if app.tab === 'allowlist'}
      <Allowlist />
    {:else if app.tab === 'history'}
      <History />
    {:else}
      <Settings />
    {/if}
  </main>

  {#if app.error}
    <div class="toast notice danger" role="alert">
      <span>{app.t('common.error', { msg: app.error })}</span>
      <button class="btn ghost" onclick={() => (app.error = null)}>{app.t('common.close')}</button>
    </div>
  {/if}

  <nav aria-label="Criba">
    {#each tabs as tab (tab.id)}
      <button class:active={app.tab === tab.id} aria-current={app.tab === tab.id ? 'page' : undefined} onclick={() => (app.tab = tab.id)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={tab.icon} /></svg>
        <span>{app.t(`nav.${tab.id}`)}</span>
      </button>
    {/each}
  </nav>
</div>

{#if showOnboarding}
  <Onboarding onclose={closeOnboarding} />
{/if}

<style>
  .shell {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    max-width: 640px;
    margin: 0 auto;
  }
  .demo {
    margin: calc(0.5rem + var(--safe-top)) 1rem 0;
    padding: 0.5rem 0.8rem;
    border-radius: 10px;
    background: var(--silence-soft);
    color: var(--silence);
    font-size: 0.82rem;
    font-weight: 600;
  }
  main {
    flex: 1;
    padding: calc(1rem + var(--safe-top)) 1rem calc(6rem + var(--safe-bottom));
  }
  .demo + main {
    padding-top: 1rem;
  }
  nav {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    background: var(--surface);
    border-top: 1px solid var(--border);
    padding-bottom: var(--safe-bottom);
    z-index: 20;
  }
  nav button {
    flex: 1;
    max-width: 128px;
    display: grid;
    justify-items: center;
    gap: 0.1rem;
    padding: 0.5rem 0.2rem 0.55rem;
    border: 0;
    background: none;
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
  }
  nav svg {
    width: 1.5rem;
    height: 1.5rem;
    fill: currentColor;
    padding: 0.15rem 0.9rem;
    box-sizing: content-box;
    border-radius: 999px;
  }
  nav button.active {
    color: var(--accent);
  }
  nav button.active svg {
    background: var(--accent-soft);
  }
  .toast {
    position: fixed;
    left: 1rem;
    right: 1rem;
    bottom: calc(5rem + var(--safe-bottom));
    display: flex;
    align-items: center;
    gap: 0.5rem;
    z-index: 40;
    max-width: 600px;
    margin: 0 auto;
  }
  .toast span {
    flex: 1;
  }
</style>
