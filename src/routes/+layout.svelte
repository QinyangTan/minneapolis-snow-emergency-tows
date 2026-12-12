<script lang="ts">
  import '../app.css';
  import '../story.css';
  import '../viz-upgrade.css';
  import '../comparison-evidence.css';
  import '../event-constellation.css';
  import { onMount } from 'svelte';
  import { fitSelects } from '$lib/selectFit.mjs';
  onMount(() => fitSelects());
</script>

<slot />
