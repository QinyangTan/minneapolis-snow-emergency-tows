<script lang="ts">
 export let loading=false; export let error=''; export let retry:()=>void=()=>{};
</script>
{#if loading}<div class="data-status" role="status">Loading and checking the data…</div>{:else if error}<div class="data-status" role="alert"><strong>Data unavailable</strong><p>{error}</p><p>Charts are paused until the data passes validation.</p><button type="button" on:click={retry}>Retry data</button></div>{/if}
<style>.data-status{margin:20px 5%;padding:20px;background:#fff5ef;border:1px solid #af7565;border-radius:8px;color:#173449;font-size:16px;line-height:1.6}button{min-height:44px;padding:8px 16px;cursor:pointer}button:focus-visible{outline:3px solid #a8343e}</style>
