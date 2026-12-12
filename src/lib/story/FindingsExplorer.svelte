<script lang="ts">
  import { onMount } from 'svelte';
  import ScopeNote from './ScopeNote.svelte';
  import StoryGraphic from './StoryGraphic.svelte';
  import { X_ATTRIBUTES, measurementNarrative } from './storyModel.mjs';

  type Props = { story: any; geography: any; selected?: string | null; onevent?: (id:string)=>void; onselect?: (name: string) => void };
  let { story, geography, selected = null, onevent = () => {}, onselect = () => {} }: Props = $props();

  // Numbers in the notes come from story.json so they follow the data.
  const rho = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const pp = (v: number) => Math.abs(v).toFixed(1);
  const pct = (v: number) => Math.round(v);
  const byDiff = $derived([...story.neighborhoods].sort((a: any, b: any) => b.gap - a.gap));
  const carFree = $derived(story.associations.find((a: any) => a.key === 'no_vehicle_pct'));
  const youngRenter = $derived(story.neighborhoodTypes.find((t: any) => t.type === 'Young renter area'));
  const homeowner = $derived(story.neighborhoodTypes.find((t: any) => t.type === 'Homeowner / family area'));
  const views = $derived([
    { id: 'hours', label: 'By hour', finding: 'Finding 1 · When',
      how: 'Each row is a rule day and each column is one clock hour. Hover a cell for its count. The red line marks when that day’s rule starts.',
      takeaway: 'Counts peak in the hours after a rule starts: 10 pm–2 am on Day 1, late morning on Days 2 and 3.' },
    { id: 'storms-snow', label: 'Storm timeline', finding: 'Finding 1 · When',
      how: 'Hover or tab to a column to see the storm, its date, tows per rule day and snowfall.',
      takeaway: 'Recorded mean tows are 46% lower in the selected 2022–25 events than in 2015–20. Missing records may contribute. Snowfall has a weak sample association (ρ = −0.21), not proof of no weather effect.' },
    { id: 'map-snow', label: 'Snow map', finding: 'Finding 2 · Where',
      how: 'Snow and police-stop share maps use identical colors and a shared percentage scale. The gap map uses a separate, zero-centered scale in percentage points. Click a neighborhood to select it everywhere.',
      takeaway: 'Snow tows cluster around the University, Uptown, Loring Park and Powderhorn.' },
    { id: 'map-ordinary', label: 'Police-stop map', finding: 'Finding 2 · Where',
      how: 'Same map for winter tows that followed a police stop, outside any Snow Emergency. Most began as suspicious-vehicle calls, not parking violations.',
      takeaway: 'Police-stop tows cluster in North Minneapolis, Phillips and Downtown West.' },
    { id: 'map-gap', label: 'Difference map', finding: 'Finding 2 · Where',
      how: 'Blue: a larger share of snow tows than of police-stop tows; orange: the reverse. Hover for exact values.',
      takeaway: 'Only 3 neighborhoods sit in both top-10 lists. These are different kinds of tows, so the map compares where each lands, not a storm effect.' },
    { id: 'glyphmap', label: 'Types map', finding: 'Finding 2 · Where',
      how: 'Background color is the neighborhood type. Pie size is snow tows; slices are Day 1, 2 and 3. Click a pie to select that neighborhood.',
      takeaway: 'The biggest pies sit in student and young-renter areas around the University, Uptown, Loring Park and Powderhorn.' },
    { id: 'dumbbell', label: 'Biggest differences', finding: 'Finding 2 · Where',
      how: 'Each row joins a neighborhood’s police-stop share (gray) and snow share (blue). Click a row to select it.',
      takeaway: `${byDiff[0].name}’s share is ${pp(byDiff[0].gap)} points higher for snow tows than for police-stop tows; ${byDiff.at(-1).name}’s is ${pp(byDiff.at(-1).gap)} points lower.` },
    { id: 'types', label: 'Neighborhood types', finding: 'Finding 3 · Why',
      how: 'Each star glyph shows a type’s profile: renters, no car, poverty, age 18–24 and tows per km. Bars compare its share of streets with its share of tows.',
      takeaway: `Young renter areas have ${pct(youngRenter.streetShare)}% of streets but ${pct(youngRenter.snowShare)}% of snow tows; homeowner and family areas have ${pct(homeowner.streetShare)}% of streets but ${pct(homeowner.snowShare)}%.` },
    { id: 'map-street', label: 'Per street-km', finding: 'Finding 3 · Why',
      how: 'Color shows snow tows per kilometer of public surface street, a fairer yardstick than residents.',
      takeaway: 'Steven’s Square, South Uptown, East Bde Maka Ska and Marcy Holmes lead; tiny-population artifacts disappear.' },
    { id: 'scatter-notes', label: 'Who carries it', finding: 'Finding 3 · Why',
      how: 'Choose the x-axis trait and the color. Each dot is a neighborhood; size is residents.',
      takeaway: `Car-free households show the strongest link with snow tows per street-km (ρ ${rho(carFree.rho)}, 95% interval ${carFree.low.toFixed(2)}–${carFree.high.toFixed(2)}); street length alone shows none.` },
    { id: 'groups', label: 'Poverty groups', finding: 'Finding 3 · Why',
      how: 'Compare each group’s share of streets with its share of snow tows and of police-stop tows.',
      takeaway: 'Snow tows per street-km peak in the second-poorest group; police-stop tows are most concentrated in the poorest.' }
  ]);

  let current = $state('storms-snow');
  let replayToken = $state(0);
  let reduced = $state(false);
  onMount(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => reduced = motion.matches;
    sync(); motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  });
  let xKey = $state('noVehicle');
  let colorBy = $state<'type' | 'gap'>('type');
  const copy = $derived(measurementNarrative(story));
  const info = $derived({...views.find(v=>v.id===current)??views[0], ...(current==='types'?{takeaway:copy.types}:current==='scatter-notes'?{takeaway:copy.association}:{})});
</script>

<section class="findings-explorer" aria-labelledby="explorer-title">
  <div class="section-heading">
    <h2 id="explorer-title">Three findings.<br /><em>Your controls.</em></h2>
    <p>Every chart from the story, with its own controls. The neighborhood you select here is the same one the dashboard highlights.</p>
  </div>
  <div class="explorer-controls">
    <button class="replay-chart" type="button" disabled={reduced} onclick={() => replayToken++}>Replay chart animation</button>
    <div class="view-tabs" role="group" aria-label="Choose a chart">
      {#each views as v (v.id)}
        <button type="button" aria-pressed={current === v.id} class:active={current === v.id} onclick={() => current = v.id}>{v.label}</button>
      {/each}
    </div>
    {#if current.startsWith('scatter')}
      <label class="x-select">X-axis
        <select bind:value={xKey}>
          {#each Object.entries(X_ATTRIBUTES) as [key, label]}<option value={key}>{label}</option>{/each}
        </select>
      </label>
      <label class="x-select">Color
        <select bind:value={colorBy}>
          <option value="type">Neighborhood type</option>
          <option value="gap">Snow vs police-stop share</option>
        </select>
      </label>
    {/if}
  </div>
  {#if reduced}<p>Reduced motion is on; charts show their final values.</p>{/if}
  <ScopeNote {story} view={current} />
  <div class="explorer-layout">
    <div class="explorer-chart">
      <StoryGraphic {story} {geography} {onevent} view={current} {replayToken} {xKey} {colorBy} {selected} {onselect} />
    </div>
    <aside class="explorer-notes">
      <p class="finding-tag">{info.finding}</p>
      <h3>How to use</h3>
      <p>{info.how}</p>
      <h3>What it shows</h3>
      <p>{info.takeaway}</p>
      {#if selected}<p class="selected-note">Selected: <strong>{selected}</strong> <button type="button" onclick={() => onselect('all')}>Clear</button></p>{/if}
      <p class="source-note">Sources: City of Minneapolis Snow Emergency tow layers and Police Stop Data, City ACS neighborhood profiles, Public Works street centerline, NOAA MSP snowfall. Descriptive associations only, not causes or individual risk.</p>
    </aside>
  </div>
</section>

<style>
  .findings-explorer { padding: 90px max(5%, calc((100vw - 1240px) / 2)); background: #ffffff; border-top: 1px solid #dde7ef; scroll-margin-top: 20px; }
  .replay-chart { min-height:44px;padding:8px 14px;border:1px solid #8ea8bc;border-radius:6px;background:white;color:#173449;font-size:14px;cursor:pointer; }
  .replay-chart:focus-visible { outline:3px solid #a8343e;outline-offset:3px; }
  .explorer-controls { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; margin-bottom: 14px; }
  .view-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
  .view-tabs button { border: 1px solid var(--line); background: var(--paper); color: var(--ink); border-radius: 999px; padding: 8px 15px; font-size: 13px; font-weight: 600; }
  .view-tabs button:hover { border-color: var(--accent); }
  .view-tabs button.active { background: var(--ink); border-color: var(--ink); color: #ffffff; }
  .view-tabs button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .x-select { font-size: 12px; font-weight: 700; color: var(--muted); display: flex; gap: 8px; align-items: center; }
  .explorer-chart { min-width: 0; }
  .explorer-layout { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(240px, 0.75fr); gap: 26px; align-items: start; }
  .explorer-notes { background: var(--ice); border-radius: var(--r-card); padding: 20px 22px; }
  .explorer-notes h3 { font: 600 14px 'Geist', sans-serif; color: var(--ink); margin: 16px 0 4px; }
  .explorer-notes p { font-size: 14.5px; line-height: 1.6; color: var(--text); margin: 0; }
  .finding-tag { font: 500 12px var(--mono) !important; letter-spacing: 0.04em; color: var(--accent) !important; text-transform: uppercase; }
  .selected-note { margin-top: 14px !important; }
  .selected-note button { margin-left: 6px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); border-radius: 999px; padding: 2px 10px; font-size: 12px; }
  .source-note { margin-top: 16px !important; padding-top: 12px; border-top: 1px solid var(--line); font-size: 11.5px !important; color: var(--muted) !important; }
  @media (max-width: 900px) { .explorer-layout { grid-template-columns: minmax(0,1fr); } .findings-explorer { padding-top: 64px; padding-bottom: 64px; } }
</style>
