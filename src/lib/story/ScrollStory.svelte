<script lang="ts">
  import { onMount, tick } from 'svelte';
  import ScopeNote from './ScopeNote.svelte';
  import StoryGraphic from './StoryGraphic.svelte';
  import { measuredSteps } from './storyModel.mjs';

  type Props = { story: any; geography: any; selected?: string | null; onevent?: (id:string)=>void; onselect?: (name: string) => void };
  let { story, geography, selected = null, onevent = () => {}, onselect = () => {} }: Props = $props();

  const steps = $derived(measuredSteps(story));
  let active = $state(0);
  let compact = $state(false);
  let reduced = $state(false);
  let replayToken = $state(0);
  let ignoreScrollUntil = 0;
  const current = $derived(steps[active]);
  async function goTo(index: number) {
    active = Math.max(0, Math.min(steps.length - 1, index));
    ignoreScrollUntil = performance.now() + 450;
    await tick();
    if (!compact) stepNodes[active]?.scrollIntoView({block: 'center', behavior: 'instant'});
  }
  function chapter(sceneNumber: number) { goTo(steps.findIndex(step => step.scene === sceneNumber)); }

  let stepNodes: HTMLElement[] = $state([]);
  const view = $derived(steps[active]?.view ?? 'year');
  const scene = $derived(steps[active]?.scene ?? 1);

  onMount(() => {
    const mobile = matchMedia('(max-width: 900px)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { compact = mobile.matches; reduced = motion.matches; };
    sync(); mobile.addEventListener('change', sync); motion.addEventListener('change', sync);
    const observer = new IntersectionObserver((entries) => {
      if (compact || performance.now() < ignoreScrollUntil) return;
      const visible = entries.filter(entry => entry.isIntersecting);
      if (visible.length) active = Number((visible[visible.length - 1].target as HTMLElement).dataset.step);
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    stepNodes.forEach(node => node && observer.observe(node));
    return () => { observer.disconnect(); mobile.removeEventListener('change', sync); motion.removeEventListener('change', sync); };
  });

  const sceneNames = ['The hook', 'When', 'Where', 'Why', 'Explore'];
</script>

<section class="scrolly" aria-labelledby="story-title">
  <div class="scrolly-intro">
    <p class="eyebrow">THE STORY · CHOOSE A CHAPTER OR STEP</p>
    <h2 id="story-title">Three rule days.<br /><em>Different neighborhood patterns.</em></h2>
    <p>Three questions, answered one step at a time: <strong>When</strong> do snow tows happen? <strong>Where</strong> do they land? <strong>Why</strong> there? Here, Why examines associations, not causes. Use the chapter and step controls, or scroll on a larger screen; the chart changes one thing at a time.</p>
  </div>
  <div class="scrolly-body">
    <div class="scrolly-steps">
      {#each steps as step, i (step.id)}
        <article class="step" class:active={i === active} class:answer={step.answer} data-step={i} bind:this={stepNodes[i]}>
          <div class="step-card">
            {#if step.sceneTitle}<p class="scene-label">SCENE {step.scene} · {step.sceneTitle.toUpperCase()}</p>{/if}
            {#if step.question}<p class="question">{step.question}</p>{/if}
            {#if step.answer}<p class="answer-label">THE ANSWER</p>{/if}
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            {#if step.id === 'explore'}<a class="step-link" href="#focus-dashboard">Open the dashboard ↓</a>{/if}
          </div>
        </article>
      {/each}
    </div>
    <div class="scrolly-graphic">
      <nav aria-label="Story chapters">
        <ol class="scene-track">
          {#each sceneNames as name, i}
            <li class:done={scene > i + 1} class:current={scene === i + 1}><button type="button" aria-current={scene === i + 1 ? 'step' : undefined} onclick={() => chapter(i + 1)}><span>{i + 1}</span>{name}</button></li>
          {/each}
        </ol>
      </nav>
      <div class="step-controls" role="group" aria-label="Story step controls">
        <button type="button" onclick={() => goTo(active - 1)} disabled={active === 0}>Previous</button>
        <button type="button" onclick={() => goTo(active + 1)} disabled={active === steps.length - 1}>Next</button>
        <button type="button" onclick={() => replayToken++} disabled={reduced}>Replay animation</button>
      </div>
      <p class="step-status" role="status">Step {active + 1} of {steps.length} · {current.title}</p>
      {#if reduced}<p class="motion-note">Reduced motion is on. Charts show their final values without animation.</p>{/if}
      <article class="mobile-step">
        {#if current.question}<p class="question">{current.question}</p>{/if}
        <h3>{current.title}</h3><p>{current.body}</p>
        {#if current.id === 'explore'}<a href="#focus-dashboard">Open the dashboard ↓</a>{/if}
      </article>
      <ScopeNote {story} {view} />
      <StoryGraphic {story} {geography} {onevent} {view} {selected} {onselect} {replayToken} />
    </div>
  </div>
</section>

<style>
  .question { font: 700 22px/1.25 'Geist', sans-serif !important; color: #a8343e !important; margin: 2px 0 8px !important; }
  .answer-label { font: 700 12px 'Geist', sans-serif !important; letter-spacing: 0.14em; color: #ffffff !important; background: #1f5a8a; display: inline-block; padding: 3px 8px; border-radius: 4px; margin: 0 0 6px !important; width: fit-content; }
  .step.answer h3 { color: #1f5a8a; }
  .scrolly { background: var(--ice); padding: 96px max(5%, calc((100vw - 1240px) / 2)) 40px; border-top: 1px solid var(--line); }
  .scrolly-intro { max-width: 760px; margin-bottom: 32px; }
  .scrolly-intro h2 { font: 600 clamp(36px, 4.6vw, 64px)/1.02 'Geist', sans-serif; letter-spacing: -0.045em; color: var(--ink); margin: 0 0 16px; }
  .scrolly-intro p:last-child { font-size: 17px; line-height: 1.7; color: var(--text); margin: 0; }
  .scrolly-body { display: grid; grid-template-columns: minmax(260px, 0.72fr) minmax(0, 1.5fr); gap: 40px; align-items: start; }
  .scrolly-steps { padding-bottom: 30vh; }
  .step { min-height: 72vh; display: flex; flex-direction: column; justify-content: center; }
  .step-card { border-left: 3px solid var(--line); padding: 4px 0 4px 18px; transition: border-color 300ms ease; }
  .step.active .step-card { border-left-color: var(--accent); }
  .step h3 { font: 500 30px/1.12 'Geist', sans-serif; color: var(--ink); margin: 8px 0 12px; letter-spacing: -0.035em; }
  .step p { font-size: 17px; line-height: 1.65; color: var(--text); margin: 0; max-width: 46ch; }
  .scene-label { font: 500 12px var(--mono) !important; letter-spacing: 0.04em; color: var(--accent) !important; margin-bottom: 4px !important; }
  .step-link { display: inline-block; margin-top: 16px; font-weight: 700; color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
  .scrolly-graphic { position: sticky; top: 4vh; }
  .scene-track { list-style: none; padding: 0; margin: 0 0 10px; display: flex; gap: 6px; flex-wrap: wrap; }
  .scene-track li { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: #415b70; padding: 4px 10px 4px 4px; border-radius: 999px; background: #e8f0f6; }
  .scene-track span { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #ffffff; font-size: 11px; }
  .scene-track li.done { color: #1f5a8a; }
  .scene-track li.current { background: #0b1d32; color: #ffffff; }
  .scene-track li.current span { background: #a2353e; color: #ffffff; }
  .scene-track button { display:flex;align-items:center;gap:6px;min-height:44px;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;padding:4px 8px; }
  .step-controls { display:flex;flex-wrap:wrap;gap:8px; }
  .step-controls button { min-height:44px;padding:8px 14px;border:1px solid #9bb1c4;border-radius:6px;background:white;color:#173449;font-size:14px;cursor:pointer; }
  .step-controls button:disabled { opacity:.5;cursor:default; }
  button:focus-visible { outline:3px solid #a8343e;outline-offset:3px; }
  .step-status { font-size:14px;line-height:1.5;margin:10px 0;font-weight:700;color:#173449; }
  .motion-note { font-size:13px;color:#38566d; }
  .mobile-step { display:none; }
  @media (max-width: 900px) {
    .scrolly-body { grid-template-columns: 1fr; }
    .scrolly-graphic { position:static;min-width:0;background:#f4f8fb; }
    .scrolly-steps { display:none; }
    .mobile-step { display:block;margin:16px 0;padding:16px;background:white;border-left:3px solid #215a89; }
    .mobile-step h3 { font-size:22px;line-height:1.25;margin:0 0 10px; }
    .mobile-step p { font-size:16px;line-height:1.6;margin:8px 0; }
    .scrolly { padding:40px 4% 24px; }
    .scene-track { gap:4px; }
    .scene-track li { padding:0; }
    .step { min-height: 60vh; }
    .step { justify-content: flex-end; }
    .step > * { background: rgba(255, 255, 255, 0.94); padding: 6px 12px; margin: 0; }
    .step > :first-child { border-radius: 8px 8px 0 0; padding-top: 12px; }
    .step > :last-child { border-radius: 0 0 8px 8px; padding-bottom: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .step-card { transition: none; } }
</style>
