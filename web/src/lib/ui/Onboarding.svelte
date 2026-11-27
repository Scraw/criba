<script lang="ts">
  import { app } from '../state/app.svelte'
  import Sheet from './Sheet.svelte'

  let { onclose }: { onclose: () => void } = $props()

  async function activate() {
    await app.requestRole()
    onclose()
  }
</script>

<Sheet title={app.t('onboarding.title')} {onclose}>
  <p>{app.t('onboarding.body')}</p>
  <p class="notice info small">{app.t('onboarding.note')}</p>
  {#snippet footer()}
    <button class="btn ghost" onclick={onclose}>{app.t('onboarding.later')}</button>
    <button class="btn primary" onclick={activate}>{app.t('onboarding.activate')}</button>
  {/snippet}
</Sheet>
