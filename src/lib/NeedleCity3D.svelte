<script>
  // 3D needle view of tows per street-km. three.js and the geometry load only
  // when this panel nears the viewport (dynamic import), so the rest of the page
  // never pays for them. The 2D maps and the table below carry the same numbers.
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import { needleRows, needleDomain, rulerTicks } from './needleCity/model.mjs';

  let { geography, story, selectedDay = 0, selectedEvent = 'all', selectedNeighborhood = 'all',
    onselectDay = () => {}, onselectNeighborhood = () => {} } = $props();

  let root, canvas;
  let controller = $state.raw(null);
  let status = $state('idle');           // idle → loading → ready | failed
  let labels = $state([]);
  let unfolded = $state(false);
  let view = $state('angled');
  let wide = $state(true);
  let coarse = $state(false);
  let rotate = $state(true);

  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const format = (v) => v == null ? 'n/a' : number.format(v);
  const sideBySide = $derived(unfolded && wide);
  const scope = $derived(selectedEvent === 'all' ? 'all nine events' : selectedEvent);
  const days = $derived(sideBySide ? [1, 2, 3] : [selectedDay]);
  const rowsByDay = $derived(days.map((d) => needleRows(geography, story, selectedEvent, d)));
  const max = $derived(needleDomain(geography, story, selectedEvent, sideBySide ? 1 : selectedDay));
  const ticks = $derived(rulerTicks(max));
  const selected = $derived(selectedNeighborhood !== 'all' ? selectedNeighborhood : null);
  const plates = $derived(rowsByDay.map((rows, k) => ({
    label: days[k] ? `Day ${days[k]}` : 'All days', values: new Map(rows.map((r) => [r.name, r.value]))
  })));
  const dayText = (d) => d ? `Day ${d}` : 'all three days';
  const tableRows = $derived([...rowsByDay[0]].sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.name.localeCompare(b.name)));
  const names = $derived(geography.features.map((f) => f.properties.name).sort((a, b) => a.localeCompare(b)));
  const detail = $derived(selected ? rowsByDay.map((rows, k) => ({ day: days[k], ...rows.find((r) => r.name === selected) })) : []);

  function cssColor(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }

  onMount(() => {
    const wideQuery = matchMedia('(min-width: 900px)'), coarseQuery = matchMedia('(pointer: coarse)');
    const media = () => { wide = wideQuery.matches; coarse = coarseQuery.matches; };
    media(); rotate = !coarse;
    wideQuery.addEventListener('change', media); coarseQuery.addEventListener('change', media);
    let cancelled = false;
    const start = async () => {
      status = 'loading';
      try {
        const [{ createNeedleCity }, geometry] = await Promise.all([
          import('./needleCity/scene.mjs'),
          fetch(`${base}/3d/needle-city-geometry.json`).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
        ]);
        if (cancelled) return;
        controller = createNeedleCity(canvas, geometry, {
          colors: { land: cssColor('--ice-2', '#e8f0f7'), side: cssColor('--line', '#d6e2ec'), edge: '#9fb4c8', water: '#a6c5dd',
            needle: cssColor('--accent-2', '#2c78b2'), selected: cssColor('--ink', '#0b1d32'), highlight: '#ffffff', muted: cssColor('--muted', '#4a6278') },
          format,
          onSelect: (name) => onselectNeighborhood(name),
          onLabels: (next) => { labels = next; },
          onFailure: () => { status = 'failed'; }
        });
        status = 'ready';
      } catch {
        if (!cancelled) status = 'failed';
      }
    };
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect(); start();
    }, { rootMargin: '400px 0px' });
    observer.observe(root);
    return () => {
      cancelled = true; observer.disconnect();
      wideQuery.removeEventListener('change', media); coarseQuery.removeEventListener('change', media);
      controller?.dispose();
    };
  });

  $effect(() => { controller?.update({ plates, max, ticks, selected, view }); });
  $effect(() => { controller?.setRotate(rotate); });
</script>

<div class="needle-city" bind:this={root} data-status={status}>
  <div class="toolbar">
    <div class="group" role="group" aria-label="Emergency day">
      {#each [0, 1, 2, 3] as d}
        <button aria-pressed={!sideBySide && selectedDay === d} onclick={() => { unfolded = false; onselectDay(d); }}>{d ? `Day ${d}` : 'All days'}</button>
      {/each}
      {#if wide}<button aria-pressed={sideBySide} onclick={() => unfolded = !unfolded}>Days side by side</button>{/if}
    </div>
    <div class="group" role="group" aria-label="Camera">
      <button aria-pressed={view === 'top'} onclick={() => view = view === 'top' ? 'angled' : 'top'}>Top view</button>
      <button onclick={() => controller?.resetView()} disabled={status !== 'ready'}>Reset view</button>
      {#if coarse}<button aria-pressed={rotate} onclick={() => rotate = !rotate}>Drag to rotate</button>{/if}
    </div>
    <div class="picker">
      <label for="needle-city-neighborhood">Neighborhood</label>
      <select id="needle-city-neighborhood" value={selected ?? ''} onchange={(e) => onselectNeighborhood(e.currentTarget.value || 'all')}>
        <option value="">None</option>
        {#each names as name}<option value={name}>{name}</option>{/each}
      </select>
    </div>
  </div>

  <div class="stage">
    <canvas bind:this={canvas} tabindex="0" aria-describedby="needle-city-legend"
      aria-label="3D map of Minneapolis neighborhoods. Needle height shows tows per street-kilometer. Drag or use arrow keys to rotate, plus and minus to zoom, Home to reset. Click a neighborhood to select it."></canvas>
    <div class="labels" aria-hidden="true">
      {#each labels as label, i (i)}
        <span class="label {label.kind}" style:left="{label.x}px" style:top="{label.y}px">{label.text}</span>
      {/each}
    </div>
    {#if status === 'idle' || status === 'loading'}
      <p class="state" role="status">Loading the 3D view…</p>
    {:else if status === 'failed'}
      <p class="state" role="status">The 3D view isn't available in this browser. The same values are in the table below and in the <a href="#geography">2D day maps</a>.</p>
    {/if}
  </div>

  <p class="legend" id="needle-city-legend">
    <span class="needle-key" aria-hidden="true"></span>
    <span><b>Needle height = tows per street-km</b>, {scope}, {sideBySide ? 'Days 1–3' : dayText(selectedDay)}. Scale 0–{format(max)}{selectedDay || sideBySide ? ', shared by Days 1–3' : ' (three-day total)'}.
    Every needle has the same width, so neighborhood area does not add weight. The camera is orthographic: equal values look equally tall anywhere on the map.</span>
  </p>
  {#if !coarse}<p class="hint">Drag to rotate · scroll to zoom · click a neighborhood · arrow keys rotate, + / − zoom, Home resets.</p>{/if}

  <div class="readout" aria-live="polite">
    {#if detail.length}
      <b>{selected}</b>
      {#each detail as d}
        <span>{sideBySide ? `Day ${d.day}: ` : ''}<strong>{format(d.value)}</strong> tows/street-km = {d.count} tows ÷ {d.streetKm == null ? 'n/a' : number.format(d.streetKm)} km of street</span>
      {/each}
      <small>Short street networks make a few tows look tall; check the count.</small>
    {:else}
      Select a neighborhood on the map or in the list to read its exact value.
    {/if}
  </div>

  <details class="numbers">
    <summary>Show the numbers ({dayText(days[0])}{sideBySide ? '; other days in the readout' : ''})</summary>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (a scrolling region must be keyboard-focusable: axe scrollable-region-focusable) -->
    <div class="table-scroll" tabindex="0" role="region" aria-label="Tows per street-km table">
      <table>
        <caption>Tows per street-km, {scope}, {dayText(days[0])}. Sorted from highest.</caption>
        <thead><tr><th scope="col">Neighborhood</th><th scope="col">Tows/street-km</th><th scope="col">Tows</th><th scope="col">Street-km</th></tr></thead>
        <tbody>
          {#each tableRows as r (r.name)}
            <tr class:selected-row={r.name === selected}><th scope="row">{r.name}</th><td>{format(r.value)}</td><td>{r.count}</td><td>{r.streetKm == null ? 'n/a' : number.format(r.streetKm)}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </details>
</div>

<style>
  .needle-city{display:grid;gap:12px}
  .toolbar{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}
  .group{display:flex;flex-wrap:wrap;gap:6px}
  button{font:inherit;font-size:13px;padding:7px 11px;border:1px solid var(--line);border-radius:var(--r-ctl);background:var(--paper);color:var(--ink);cursor:pointer;min-height:36px}
  button[aria-pressed='true']{background:var(--accent);border-color:var(--accent);color:#fff}
  button:disabled{opacity:.5;cursor:default}
  button:focus-visible,select:focus-visible,canvas:focus-visible,summary:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
  .picker{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--muted)}
  .picker select{font:inherit;font-size:13px;padding:7px 10px;border:1px solid var(--line);border-radius:var(--r-ctl);background:var(--paper);color:var(--ink);min-height:36px;max-width:220px}
  .stage{position:relative;height:clamp(360px,62vh,640px);border-radius:var(--r-card);background:linear-gradient(var(--paper),var(--ice));overflow:hidden;border:1px solid var(--line-soft)}
  canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
  canvas:active{cursor:grabbing}
  .labels{position:absolute;inset:0;pointer-events:none}
  .label{position:absolute;transform:translate(-50%,-100%);white-space:nowrap;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
  .label.tick{transform:translate(6px,-50%)}
  .label.plate{transform:translate(-50%,0);font-weight:600;color:var(--accent);font-size:13px}
  .label.water{font-size:11px;font-style:italic;color:#4f7898;transform:translate(-50%,-50%);text-shadow:0 0 3px #fff,0 0 3px #fff}
  .label.selected{background:var(--ink);color:#fff;padding:3px 8px;border-radius:6px}
  .state{position:absolute;inset:auto 16px 16px 16px;margin:0;color:var(--muted);font-size:14px}
  .legend{display:flex;gap:10px;align-items:flex-start;margin:0;font-size:13px;line-height:1.5;color:var(--text)}
  .needle-key{flex:none;width:5px;height:28px;border-radius:3px;background:var(--accent-2);margin-top:2px}
  .hint{margin:0;font-size:12px;color:var(--muted)}
  .readout{display:grid;gap:2px;background:var(--ice);border-radius:var(--r-ctl);padding:10px 12px;font-size:14px;color:var(--text);min-height:48px}
  .readout small{color:var(--muted);font-size:12px}
  .numbers summary{cursor:pointer;font-size:14px;color:var(--accent)}
  .table-scroll{max-height:320px;overflow:auto;margin-top:8px}
  table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
  caption{text-align:left;color:var(--muted);font-size:12px;padding-bottom:6px}
  th,td{padding:4px 8px;border-bottom:1px solid var(--line-soft);text-align:right}
  th[scope='row'],thead th:first-child{text-align:left;font-weight:500}
  thead th{position:sticky;top:0;background:var(--paper);color:var(--muted);font-weight:600}
  .selected-row{background:var(--accent-soft)}
  @media (max-width:640px){.stage{height:min(58vh,100vw)}.picker{width:100%}.picker select{flex:1;max-width:none}}
</style>
