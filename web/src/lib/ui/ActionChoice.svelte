<script lang="ts">
  import type { Action } from '../core/matcher'
  import { app } from '../state/app.svelte'

  let { value = $bindable(), name }: { value: Action; name: string } = $props()
  const actions: Action[] = ['REJECT', 'SILENCE']
</script>

<div class="choices" role="radiogroup">
  {#each actions as a (a)}
    <label class="choice" class:selected={value === a}>
      <input type="radio" {name} value={a} bind:group={value} />
      <span class="title"><span class="badge {a}">{app.t(`action.${a}`)}</span></span>
      <ul>
        {#each app.t(`action.${a}.points`).split('|') as point, i (i)}
          <li>{point}</li>
        {/each}
      </ul>
    </label>
  {/each}
</div>

<style>
  .choices {
    display: grid;
    gap: 0.6rem;
  }
  .choice {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.2rem 0.6rem;
    padding: 0.8rem;
    border: 1.5px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    cursor: pointer;
  }
  .choice.selected {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  input {
    margin: 0.2rem 0 0;
    accent-color: var(--accent);
    width: 1.1rem;
    height: 1.1rem;
  }
  .title {
    font-weight: 600;
  }
  ul {
    grid-column: 2;
    margin: 0;
    padding-left: 1.1rem;
    font-size: 0.88rem;
    color: var(--muted);
    display: grid;
    gap: 0.15rem;
  }
</style>
