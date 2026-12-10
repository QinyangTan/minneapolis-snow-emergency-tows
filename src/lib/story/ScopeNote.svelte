<script lang="ts">
  import { scopeFor } from './storyScope.mjs';
  let {view,story}:{view:string;story:any}=$props();
</script>
<p class="scope-note"><strong>Data scope.</strong> {scopeFor(view,story)} <a href="#sample-guide">Compare samples</a> · <a href="#analysis-checks">Methods &amp; sensitivity</a></p>
<style>
  .scope-note{font-size:13px;line-height:1.6;color:#38566d;border-left:3px solid #94b3cb;padding:8px 12px;background:#edf4f9;margin:12px 0;overflow-wrap:anywhere}.scope-note a{text-decoration:underline;text-underline-offset:3px}.scope-note a:focus-visible{outline:3px solid #a8343e;outline-offset:3px}@media(max-width:900px){.scope-note{font-size:14px}}
</style>
