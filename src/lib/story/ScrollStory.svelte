<script lang="ts">
  import { onMount } from 'svelte';
  import StoryGraphic from './StoryGraphic.svelte';
  import { steps } from './storyModel.mjs';

  type Props = { story: any; geography: any; selected?: string | null; onselect?: (name: string) => void };
  let { story, geography, selected = null, onselect = () => {} }: Props = $props();

  let active = $state(0);
  let stepNodes: HTMLElement[] = $state([]);
  const view = $derived(steps[active]?.view ?? 'year');
  const scene = $derived(steps[active]?.scene ?? 1);

  onMount(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) active = Number((entry.target as HTMLElement).dataset.step);
      }
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    stepNodes.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  });

  const sceneNames = ['The hook', 'When', 'Where', 'Why', 'Explore'];
</script>

<section class="scrolly" aria-labelledby="story-title">
  <div class="scrolly-intro">
    <h2 id="story-title">The snow rule is the same on every street.<br /><em>The tows are not.</em></h2>
    <p>Three questions, answered one step at a time: <strong>When</strong> do snow tows happen? <strong>Where</strong> do they land? <strong>Why</strong> there? Scroll slowly; the chart changes one thing at a time.</p>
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
      <ol class="scene-track" aria-label="Story progress">
        {#each sceneNames as name, i}
          <li class:done={scene > i + 1} class:current={scene === i + 1} aria-current={scene === i + 1 ? 'step' : undefined}><span>{i + 1}</span>{name}</li>
        {/each}
      </ol>
      <StoryGraphic {story} {geography} {view} {selected} {onselect} />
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
  .scene-track { list-style: none; padding: 0; margin: 0 0 12px; display: flex; gap: 6px; flex-wrap: wrap; }
  .scene-track li { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--muted); padding: 4px 11px 4px 4px; border-radius: 999px; background: var(--paper); border: 1px solid var(--line); white-space: nowrap; }
  .scene-track span { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--ice-2); color: var(--ink); font-size: 11px; }
  .scene-track li.done { color: var(--accent); }
  .scene-track li.current { background: var(--ink); border-color: var(--ink); color: #ffffff; }
  .scene-track li.current span { background: var(--day-3); color: var(--ink); }
  @media (max-width: 900px) {
    .scrolly { padding: 64px 12px 32px; }
    .scrolly-intro { padding: 0 4px; }
    .scrolly-body { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .scrolly-graphic { order: -1; top: 0; z-index: 2; min-width: 0; background: var(--ice); padding: 8px 0; }
    /* One row on phones: past/future scenes collapse to their number; the current one keeps its name. */
    .scene-track { flex-wrap: nowrap; }
    .scene-track li:not(.current) { font-size: 0; gap: 0; padding: 3px; }
    .step { min-height: 60vh; justify-content: flex-end; }
    .step-card { background: var(--paper); border: 1px solid var(--line); border-left: 3px solid var(--line); border-radius: 14px; padding: 14px 16px; }
    .step p { font-size: 15.5px; }
  }
  @media (prefers-reduced-motion: reduce) { .step-card { transition: none; } }
</style>
