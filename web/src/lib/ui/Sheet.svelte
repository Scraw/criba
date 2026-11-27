<script lang="ts">
  import type { Snippet } from 'svelte'

  let { title, onclose, children, footer }: {
    title: string
    onclose: () => void
    children: Snippet
    footer?: Snippet
  } = $props()

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onclose()
  }
</script>

<svelte:window {onkeydown} />

<div class="backdrop" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
    <header>
      <h2>{title}</h2>
    </header>
    <div class="body">{@render children()}</div>
    {#if footer}
      <footer>{@render footer()}</footer>
    {/if}
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 0.45);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 50;
  }
  .sheet {
    background: var(--bg);
    width: 100%;
    max-width: 560px;
    max-height: 92vh;
    display: flex;
    flex-direction: column;
    border-radius: 20px 20px 0 0;
    padding-bottom: var(--safe-bottom);
  }
  @media (min-width: 600px) {
    .backdrop {
      align-items: center;
    }
    .sheet {
      border-radius: 20px;
    }
  }
  header {
    padding: 1.1rem 1rem 0.5rem;
  }
  .body {
    padding: 0.5rem 1rem 1rem;
    overflow-y: auto;
    display: grid;
    gap: 1rem;
  }
  footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 0.75rem 1rem 1rem;
    border-top: 1px solid var(--border);
  }
</style>
