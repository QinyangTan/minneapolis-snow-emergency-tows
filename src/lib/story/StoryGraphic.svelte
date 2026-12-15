<script lang="ts">
  import { displayNumber, signedPoints as signed } from '../displayNumber.mjs';
  import { onMount } from 'svelte';
  import MobileStoryDetails from './MobileStoryDetails.svelte';
  import { comparisonScales, mapColor, mapLegend } from './mapScales.mjs';
  import { geoMercator, geoPath } from 'd3-geo';
  import {
    W, H, DAY_COLORS, PHILLIPS, stormLayout, mean, snowColor, gapCategory, ramp, diverging,
    scatterLayout, placeLabels, topMovers, linear, fmt, fmt0, X_ATTRIBUTES,
    TYPE_ORDER, TYPE_COLORS, HOUR_ORDER, hourLabel, hourlyPeak, firstHoursShare, pieSlices, starAxes, starPoints
  } from './storyModel.mjs';
  import { arrowNav } from '../roving.mjs';

  type Props = {
    story: any;
    geography: any;
    view: string;
    chartName?: string;
    replayToken?: number;
    xKey?: string;
    colorBy?: 'type' | 'gap';
    selected?: string | null;
    onselect?: (name: string) => void;
    onevent?: (id:string)=>void;
  };
  let { story, geography, view: requestedView, chartName = 'Story', replayToken = 0, xKey = 'noVehicle', colorBy = 'type', selected = null, onevent = () => {}, onselect = () => {} }: Props = $props();

  let compact = $state(false);
  let replaying = $state(false);
  let replayStart = $state('');
  const view = $derived(replaying ? replayStart : requestedView);
  const mapLayout = $derived(['map-snow','map-ordinary','map-gap','map-street','phillips','explore','glyphmap'].includes(requestedView));
  onMount(() => {
    const query = matchMedia('(max-width: 900px)');
    const sync = () => compact = query.matches;
    sync(); query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  });
  $effect(() => {
    const token = replayToken;
    const target = requestedView;
    if (!token || matchMedia('(prefers-reduced-motion: reduce)').matches) { replaying = false; return; }
    replayStart = target.startsWith('scatter') ? 'glyphmap' : target === 'map-snow' ? 'map-ordinary' : target.startsWith('map-') || target === 'phillips' || target === 'explore' ? 'map-snow' : target === 'year-slice' ? 'year' : '';
    replaying = true;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => { replaying = false; });
    });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  });
  let hover = $state('');
  $effect(() => { requestedView; xKey; colorBy; selected; hover = ''; });
  const dayColor = DAY_COLORS as Record<number, string>;
  const xAttr = X_ATTRIBUTES as Record<string, string>;
  const rho = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

  const GAP_COLORS = { gain: '#2c78b2', loss: '#3a4656', flat: '#c9d3dd' };
  const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

  const isYear = $derived(view === 'year' || view === 'year-slice');
  const isStorms = $derived(view.startsWith('storms'));
  const isMap = $derived(['map-snow', 'map-ordinary', 'map-gap', 'map-street', 'phillips', 'explore'].includes(view));
  const isDumbbell = $derived(view === 'dumbbell');
  const isScatter = $derived(view.startsWith('scatter'));
  const isGroups = $derived(view === 'groups');
  const isHours = $derived(view === 'hours');
  const isTypes = $derived(view === 'types');
  const isGlyph = $derived(view === 'glyphmap');
  const typeColor = TYPE_COLORS as Record<string, string>;
  function tint(hex: string, t = 0.45) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(255 - (255 - v) * t));
    return `rgb(${c.join(',')})`;
  }
  const dotColor = (row: any) => colorBy === 'type' ? (typeColor[row.type] ?? '#c9d3dd') : GAP_COLORS[gapCategory(row.gap) as 'gain' | 'loss' | 'flat'];

  const byName = $derived(new Map(story.neighborhoods.map((h: any) => [h.name, h])));

  // ---------- year bars
  const yearX = linear(0, 100, 130, 700);

  // ---------- storms
  const stormGeo = $derived(stormLayout(story.storms));
  const early = $derived(stormGeo.columns.filter((c: any) => !c.late));
  const late = $derived(stormGeo.columns.filter((c: any) => c.late));
  const earlyMean = $derived(mean(early.map((c: any) => c.tows)));
  const lateMean = $derived(mean(late.map((c: any) => c.tows)));
  // Quarantined storms that fall in the 2020–22 gap between the early and late columns.
  const gapQuarantined = $derived(story.quarantined.filter((q: any) => q.start > early.at(-1)?.start && q.start < late[0]?.start).length);
  const seasonTicks = $derived.by(() => {
    const seen = new Map();
    for (const c of stormGeo.columns) if (!seen.has(c.winter)) seen.set(c.winter, c.center);
    return [...seen.entries()].filter(([w]) => ['2015/16', '2017/18', '2018/19', '2019/20', '2022/23', '2024/25', '2025/26'].includes(w));
  });

  // ---------- map
  const projection = $derived(geoMercator().fitExtent([[10, 30], [470, 530]], geography));
  const path = $derived(geoPath(projection));
  const areas = $derived(geography.features.map((f: any) => {
    const name = f.properties.name;
    const [cx, cy] = path.centroid(f);
    return { name, d: path(f) ?? '', cx, cy, row: byName.get(name) as any, props: f.properties };
  }));
  // Highlight outlines live in their own top layer: drawn inside the fill loop, later neighbors' white
  // edges covered half of each dark stroke, so adjacent Phillips outlines came out uneven and doubled.
  const outlined = $derived(areas.filter((a: any) => a.name === selected ||
    (view === 'phillips' && (PHILLIPS.includes(a.name) || a.name === 'South Uptown'))));
  const scales = $derived(comparisonScales(story.neighborhoods));
  const metric = $derived(view === 'map-snow' ? 'snow' : view === 'map-ordinary' ? 'ordinary' : view === 'map-gap' ? 'gap' : 'street');
  const metricInfo = $derived({
    snow: { title: 'Share of snow tows', unit: '%', key: 'snowShare' },
    ordinary: { title: 'Share of police-stop tows', unit: '%', key: 'ordinaryShare' },
    gap: { title: 'Storm share gap', unit: ' pp', key: 'gap' },
    street: { title: 'Snow tows per street-km', unit: '', key: 'perStreetKm' }
  }[metric]);
  const legend = $derived(mapLegend(metric, scales));
  function fillFor(row: any): string {
    return mapColor(row?.[metricInfo.key], metric, scales);
  }
  const mapList = $derived.by(() => {
    if (view === 'phillips') return [...PHILLIPS, 'South Uptown'].map((n) => byName.get(n)).filter(Boolean);
    const key = metricInfo.key;
    const sorted = [...story.neighborhoods].filter((h: any) => h[key] != null).sort((a: any, b: any) => b[key] - a[key]);
    return metric === 'gap' ? [...sorted.slice(0, 3), ...sorted.slice(-3)] : sorted.slice(0, 6);
  });
  const mapTitle = $derived(view === 'phillips' ? 'Snow tows per street-km' : metricInfo.title);
  const listHeading = $derived(view === 'phillips' ? 'Phillips vs South Uptown' : metric === 'gap' ? 'Largest differences each way' : 'Highest values');
  const mapNote = $derived(view === 'phillips' ? ['Similar density and renter share,', 'very different snow-tow counts.']
    : metric === 'gap' ? ['Snow share minus police-stop share.', 'Where each lands, not a storm effect.']
    : ['Click a neighborhood to follow it', 'through the story and dashboard.']);
  const listValue = (h: any) => view === 'phillips' ? `${fmt0.format(h.snowTows)} tows` : metric === 'gap' ? `${signed(h.gap)} pp` : fmt.format(h[metricInfo.key]) + metricInfo.unit;
  // ---------- dumbbell
  const movers = $derived(topMovers(story.neighborhoods));
  const dx = linear(0, 12, 300, 700);

  // ---------- scatter
  const sr = 560; // plot right edge
  const sx = 590; // side panel left edge (scatter and poverty groups), desktop only
  const sb = $derived(compact ? 340 : 470); // plot floor: shorter on phones, where the chart sits in a sticky header
  const scatter = $derived(scatterLayout(story.neighborhoods, xKey, { bottom: sb }));
  const scatterByName = $derived(new Map<string, any>(scatter.points.map((p: any) => [p.name, p])));
  const yTicks = $derived([0, 1, 5, 10, 20, 30, 40, 50].filter((t) => t <= scatter.yMax));
  const noteNames = ["Steven's Square - Loring Heights", 'East Bde Maka Ska', 'South Uptown', 'Marcy Holmes', 'Camden Industrial', 'Jordan'];
  const labeled = $derived(scatter.points.filter((p: any) => (view === 'scatter-notes' && noteNames.includes(p.name)) || p.name === selected));
  const dotLabels = $derived(placeLabels(
    labeled.map((p: any) => ({ ...p, label: p.name.replace("Steven's Square - Loring Heights", 'Steven’s Square') })),
    { fontSize: compact ? 18 : 12, xMin: compact ? 52 : 84, xMax: sr + 16, obstacles: scatter.points.filter((p: any) => gapCategory(p.row.gap) !== 'flat' || labeled.includes(p)) }
  ));
  // One tab stop per chart; arrow keys move between marks (see roving.mjs).
  const dotStop = $derived(scatterByName.has(selected ?? '') ? selected : scatter.points[0]?.name);

  // ---------- poverty groups
  const gb = $derived(compact ? 340 : 450); // bar floor
  const gy = $derived(linear(0, 45, gb, 100));
  const gw = 96; // group pitch
  const groupNames = ['Least poor', 'Second', 'Middle', 'Fourth', 'Poorest'];
  const groupSizes = $derived(story.povertyGroups.map((g: any) => g.neighborhoods));
  const peakGroup = $derived(story.povertyGroups.reduce((a: any, b: any) => (b.perStreetKm > a.perStreetKm ? b : a)));

  const GAP_KEY = [[GAP_COLORS.gain, '+2 pp or more'], [GAP_COLORS.loss, '−2 pp or less'], [GAP_COLORS.flat, 'within ±2 pp']];
  const assocLabel = (a: any) => a.label.replace('Households without a vehicle', 'No vehicle').replace('People below poverty', 'Poverty').replace('Renter households', 'Renters').replace('Residents aged ', 'Age ').replace('Population density', 'Density');
  // Phone crops: map, scatter and poverty groups keep only their plot; their side panels follow as HTML.
  const zoomed = $derived(compact && (isMap || isScatter || isGroups));
  const viewBox = $derived(!zoomed ? `0 0 ${W} ${H}` : isMap ? '0 24 480 512' : isScatter ? `44 48 548 ${sb + 6}` : `24 52 536 ${gb - 4}`);

  // Reserve space on both edges for the larger phone labels.
  const hourLeft = 96, hourStep = 25;
  const hourMax = $derived(Math.max(...Object.values(story.hours.byDay as Record<string, number[]>).flat()));
  const typeAxes = $derived(starAxes(story.neighborhoodTypes));
  const tx = linear(0, 50, 330, 690);
  function typeReadout(t: any) {
    return `${t.type} · ${t.neighborhoods} neighborhoods · ${fmt.format(t.streetShare)}% of streets · ${fmt.format(t.snowShare)}% of snow tows · ${fmt.format(t.ordinaryShare)}% of police-stop tows · renters ${fmt0.format(t.renters)}%, no car ${fmt0.format(t.noVehicle)}%, poverty ${fmt.format(t.poverty)}%, age 18–24 ${fmt.format(t.age1824)}%, ${fmt.format(t.perStreetKm)} snow tows per street-km`;
  }
  function readoutFor(name: string) {
    const h: any = byName.get(name);
    if (!h) return name;
    if (isScatter) {
      const value = h[xKey] == null ? 'Unavailable' : displayNumber(h[xKey]) + '%';
      return `${name} · ${xAttr[xKey].replace(' (%)', '')} ${value} · ${displayNumber(h.population)} residents · ${displayNumber(h.perStreetKm)} snow tows per street-km · ${h.type ?? 'Unclassified'} · difference ${signed(h.gap)} pp`;
    }
    if (isGlyph) {
      const days = areas.find((area: any) => area.name === name)?.props.days;
      const daily = [1, 2, 3].map(d => `Day ${d} · ${days?.[d] ?? 0}`).join(', ');
      return `${name} · ${h.type ?? 'Unclassified'} · ${daily} · ${fmt0.format(h.snowTows)} snow tows in total`;
    }
    return `${name}${h.type ? ' (' + h.type.toLowerCase() + ')' : ''} · snow share ${fmt.format(h.snowShare)}% · police-stop share ${fmt.format(h.ordinaryShare)}% · difference ${signed(h.gap)} pp · ${displayNumber(h.perStreetKm)} snow tows per street-km`;
  }
  function stormReadout(c: any) {
    return `${c.name} · ${monthFmt.format(new Date(c.start))} · ${fmt0.format(c.tows)} tows (Day 1 ${c.day1}, Day 2 ${c.day2}, Day 3 ${c.day3}) · ${fmt.format(c.snowMm / 10)} cm of snow`;
  }
  const SRC_TOWS = 'City of Minneapolis Snow Emergency tow layers';
  const SRC_STOP = 'City Police Stop Data (calls ending in a tow)';
  const SRC_CONTEXT = `${SRC_TOWS} · ${SRC_STOP} · City ACS neighborhood profiles · Public Works street centerline`;
  const source = $derived(
    isYear ? 'City Traffic & Parking Services annual reports'
    : view === 'storms-snow' ? `${SRC_TOWS} · NOAA MSP snowfall`
    : isStorms ? SRC_TOWS
    : view === 'map-snow' ? `${SRC_TOWS}, nine FP1 study-sample storms`
    : view === 'map-ordinary' ? SRC_STOP
    : view === 'map-gap' || isDumbbell ? `${SRC_TOWS} · ${SRC_STOP}`
    : view === 'map-street' || view === 'explore' ? `${SRC_TOWS} · Public Works street centerline`
    : SRC_CONTEXT);
  // Focus can scroll a different mark under a stationary pointer. Only actual
  // pointer movement should replace the keyboard readout. Taps use click.
  function previewMark(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const label = (event.currentTarget as SVGElement).getAttribute('aria-label');
    if (label) hover = label;
  }
  function pick(name: string) { onselect(name); hover = readoutFor(name); }
  function hourReadout(day: number, h: number, counts: number[]) {
    const total = counts.reduce((sum, value) => sum + value, 0);
    const share = total ? fmt.format(100 * counts[h] / total) + '%' : 'Unavailable';
    return `Day ${day} · ${hourLabel(h)}–${hourLabel((h + 1) % 24)} · ${fmt0.format(counts[h])} calls (${share} of Day ${day})`;
  }
  function moveHour(event: KeyboardEvent, day: number, column: number, text: string) {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); hover = text; return; }
    let row = day - 1, col = column;
    switch (event.key) {
      case 'ArrowLeft': col = (col + 23) % 24; break;
      case 'ArrowRight': col = (col + 1) % 24; break;
      case 'ArrowUp': row = (row + 2) % 3; break;
      case 'ArrowDown': row = (row + 1) % 3; break;
      case 'Home': col = 0; break;
      case 'End': col = 23; break;
      default: return;
    }
    event.preventDefault();
    const svg = (event.currentTarget as SVGElement).ownerSVGElement;
    svg?.querySelectorAll<SVGRectElement>('rect.cell')[row * 24 + col]?.focus();
  }
  function keyPick(event: KeyboardEvent, name: string) {
    arrowNav(event);
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(name); }
  }
</script>

<figure class="story-graphic" class:replay-reset={replaying}>
  {#if compact && !mapLayout}<p class="chart-pan-hint">Swipe across the chart for full-size labels. Exact values are below.</p>{/if}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to pan the full-size chart.) -->
  <div class="chart-viewport" class:wide-chart={compact && !mapLayout} tabindex={compact && !mapLayout ? 0 : undefined} role="region" aria-label={chartName + " chart viewport"}>
  <svg viewBox={`0 0 ${compact && mapLayout ? 480 : W} ${H}`} role="group" aria-label={`Scroll story chart: ${view}`}>
    <!-- YEAR BARS -->
    <g class="layer" class:on={isYear} aria-hidden={!isYear}>
      <text x="130" y="70" class="chart-title">Public-street tows per year · snow-emergency slice</text>
      {#each story.annual as a, i (a.year)}
        {@const share = a.snowTows / a.publicStreetTows * 100}
        <g>
          <text x="112" y={150 + i * 110 + 34} class="axis-label big" text-anchor="end">{a.year}</text>
          <rect x="130" y={150 + i * 110} width={yearX(100) - 130} height="56" rx="4" fill="#ffffff" stroke="#c9d6e2" />
          {#each [10, 20, 30, 40, 50, 60, 70, 80, 90] as t}<line x1={yearX(t)} x2={yearX(t)} y1={150 + i * 110 + 56} y2={150 + i * 110 + (t === 50 ? 46 : 50)} class="tick" />{/each}
          <rect class="grow-x" class:shown={view === 'year-slice'} x={yearX(100 - share)} y={150 + i * 110}
            width={yearX(share) - 130} height="56" rx="4" fill={a.year === 2025 ? '#0b1d32' : '#9cc3e0'} />
          <text x="140" y={150 + i * 110 + 34} class="bar-text">{fmt0.format(a.publicStreetTows)} tows</text>
          <text class="fade" class:shown={view === 'year-slice'} x={yearX(100 - share) - 8} y={150 + i * 110 + 34} text-anchor="end"
            font-weight="800" fill={a.year === 2025 ? '#0b1d32' : '#1f5a8a'}>{fmt.format(share)}% snow</text>
        </g>
      {/each}
      <text x="130" y="500" class="note">2025: {fmt0.format(story.annual[2].snowTows)} snow tows by the City’s count.</text>
    </g>

    <!-- STORM TIMELINE -->
    <g class="layer" class:on={isStorms} aria-hidden={!isStorms}>
      <text x="70" y="70" class="chart-title">Tows per storm by rule day · {story.storms.length} clean storms in date order</text>
      {#each [0, 500, 1000, 1500, 2000] as t}
        <line x1="70" x2="740" y1={stormGeo.y(t)} y2={stormGeo.y(t)} class="grid" />
        <text x="62" y={stormGeo.y(t) + 4} text-anchor="end" class="axis-label">{fmt0.format(t)}</text>
      {/each}
      {#each stormGeo.columns as c, i (c.id)}
        <g class="column" class:grown={isStorms} style={`transition-delay:${isStorms ? i * 18 : 0}ms`}
          role="button" tabindex={isStorms ? 0 : -1} aria-label={stormReadout(c)}
          onpointermove={previewMark} onfocus={() => hover = stormReadout(c)} onclick={() => onevent(c.id)} onkeydown={(event) => {if(event.key==='Enter'||event.key===' '){event.preventDefault();onevent(c.id);}}}>
          {#each c.segments as s}<rect x={c.x} y={s.y} width={c.width} height={s.h} fill={dayColor[s.day]} />{/each}
          <rect class="hit" x={c.x - 2} y="100" width={c.width + 4} height="330" fill="transparent" />
        </g>
        <rect class="fade" class:shown={view === 'storms-snow'} x={c.x} y="440" width={c.width} height="12" fill={snowColor(c.snowMm)} />
      {/each}
      {#if stormGeo.gapX}
        <line x1={stormGeo.gapX} x2={stormGeo.gapX} y1="300" y2="470" class="dash" />
        <text x={stormGeo.gapX} y="488" text-anchor="middle" class="note">{gapQuarantined} storms quarantined ({story.quarantined.length} in all)</text>
      {/if}
      {#each seasonTicks as [w, x], i}<text x={x} y={(view === 'storms-snow' ? 470 : 452) + (w === '2025/26' ? (compact ? 18 : 14) : 0)} text-anchor="middle" class="axis-label">{w}</text>{/each}
      <g class="fade" class:shown={view === 'storms-avg' || view === 'storms-snow'}>
        <line x1={early[0]?.x} x2={early.at(-1)?.x + early.at(-1)?.width} y1={stormGeo.y(earlyMean)} y2={stormGeo.y(earlyMean)} class="mean" />
        <line x1={late[0]?.x} x2={late.at(-1)?.x + late.at(-1)?.width} y1={stormGeo.y(lateMean)} y2={stormGeo.y(lateMean)} class="mean" />
        <line x1={early[6]?.x} x2={early[6]?.x} y1={stormGeo.y(earlyMean) - 66} y2={stormGeo.y(earlyMean)} class="leader" />
        <text x={early[6]?.x} y={stormGeo.y(earlyMean) - 72} class="annot">avg {fmt0.format(earlyMean)} per storm · 2015–20</text>
        <line x1={late[0]?.x} x2={late[0]?.x} y1={stormGeo.y(lateMean) - 40} y2={stormGeo.y(lateMean)} class="leader" />
        <text x={late[0]?.x} y={stormGeo.y(lateMean) - 70} class="annot">avg {fmt0.format(lateMean)} · 2022–25</text>
        <text x={late[0]?.x} y={stormGeo.y(lateMean) - 48} class="annot accent">−{fmt0.format((1 - lateMean / earlyMean) * 100)}%</text>
      </g>
      <g class="fade" class:shown={view === 'storms-snow'}>
        <text x="62" y="450" text-anchor="end" class="axis-label">snow</text>
        <text x="70" y="508" class="note">Snowfall bins (cm, Day 1 + two days before): &lt;13 · 13–20 · 20–27 · &gt;27. Darker = more snow.</text>
        <text x="70" y="524" class="note">ρ(snowfall, tows) = {rho(story.totals.snowfallSpearman)}, 95% interval {rho(story.totals.snowfallSpearmanCi[0])} to {rho(story.totals.snowfallSpearmanCi[1])}.</text>
      </g>
      <g class="legend-days">
        {#each [1, 2, 3] as d}<rect x={70 + (d - 1) * 150} y="84" width="12" height="12" rx="3" fill={dayColor[d]} /><text x={88 + (d - 1) * 150} y="95" class="axis-label">{['Day 1 · routes', 'Day 2 · even side', 'Day 3 · odd side'][d - 1]}</text>{/each}
      </g>
    </g>

    <!-- MAP -->
    <g class="layer" class:on={isMap || isGlyph} aria-hidden={!(isMap || isGlyph)}>
      {#each areas as a (a.name)}
        <path class="area" d={a.d} fill={isGlyph ? (a.row?.type ? tint(typeColor[a.row.type], 0.42) : '#eef2f6') : fillFor(a.row)} stroke="#ffffff" stroke-width="0.8"
          role="button" tabindex={(isMap || isGlyph) && a.name === (selected ?? areas[0]?.name) ? 0 : -1} aria-label={readoutFor(a.name)}
          onpointermove={previewMark} onfocus={() => hover = readoutFor(a.name)}
          onclick={() => pick(a.name)} onkeydown={(e) => keyPick(e, a.name)} />
      {/each}
      <!-- Selection and Phillips outlines sit in their own layer above every shape, so neighbors never cover them. -->
      <g pointer-events="none" aria-hidden="true" fill="none" stroke-linejoin="round">
        {#each outlined as a (a.name)}<path d={a.d} stroke="#ffffff" stroke-width="4.5" />{/each}
        {#each outlined as a (a.name)}<path d={a.d} stroke="#cc5a61" stroke-width={a.name === selected ? 2.5 : 1.8} />{/each}
      </g>
      <g class="fade" class:shown={isGlyph}>
        {#each areas as a (a.name)}
          {@const days = a.props?.days}
          {#if days && a.row?.snowTows}
            {@const r = 2.5 + 15.5 * Math.sqrt(a.row.snowTows / 577)}
            <g class="pie" role="button" tabindex="-1" aria-label={readoutFor(a.name)}
              onpointermove={previewMark} onfocus={() => hover = readoutFor(a.name)}
              onclick={() => pick(a.name)} onkeydown={(e) => keyPick(e, a.name)}>
              {#each pieSlices([days['1'] ?? 0, days['2'] ?? 0, days['3'] ?? 0], a.cx, a.cy, r) as sl}{#if sl.d}<path d={sl.d} fill={dayColor[sl.i + 1]} stroke="#ffffff" stroke-width="0.8" />{/if}{/each}
              {#if selected === a.name}<circle cx={a.cx} cy={a.cy} r={r + 3} fill="none" stroke="#cc5a61" stroke-width="2.5" />{/if}
            </g>
          {/if}
        {/each}
        <text x="500" y="70" class="chart-title">Neighborhood types and snow tows</text>
        <text x="500" y="90" class="note">Color = neighborhood type · pie = snow tows</text>
        {#each TYPE_ORDER as t, i}
          <rect x="500" y={112 + i * 24} width="14" height="14" fill={tint(typeColor[t], 0.42)} stroke={typeColor[t]} />
          <text x="522" y={124 + i * 24} class="list-name">{t}</text>
          <text x="740" y={124 + i * 24} text-anchor="end" class="list-val">{fmt0.format(story.neighborhoodTypes.find((x: any) => x.type === t)?.snowShare ?? 0)}%</text>
        {/each}
        <text x="740" y="104" text-anchor="end" class="note">share of snow tows</text>
        {#each [[50, 'less'], [250, ''], [577, 'Marcy Holmes 577']] as [v, lbl], i}
          {@const r = 2.5 + 15.5 * Math.sqrt(Number(v) / 577)}
          <circle cx={520 + i * 44} cy="268" r={r} fill="#ffffff" stroke="#4a6178" />
          <text x={520 + i * 44} y="300" text-anchor="middle" class="note">{v}</text>
        {/each}
        <text x="500" y="324" class="note">pie size = snow tows (9 storms)</text>
        {#each [1, 2, 3] as d}<rect x="500" y={340 + (d - 1) * 20} width="12" height="12" fill={dayColor[d]} /><text x="518" y={350 + (d - 1) * 20} class="note">{['Day 1 · routes', 'Day 2 · even side', 'Day 3 · odd side'][d - 1]}</text>{/each}
        <text x="500" y="424" class="note">Types use City ACS data; rules:</text>
        <text x="500" y="440" class="note">student = 25%+ aged 18–24; young renter</text>
        <text x="500" y="456" class="note">= 60%+ renters, &lt;20% poverty; lower-income</text>
        <text x="500" y="472" class="note">= 20%+ poverty; homeowner = &lt;40% renters.</text>
      </g>
      <g class="fade" class:shown={isMap}>
      {#if !compact}
      <text x="500" y="70" class="chart-title">{mapTitle}</text>
      <foreignObject x="500" y="80" width="240" height="40">
        <div class="legend-bar" style={`background:${legend.gradient}`}></div>
      </foreignObject>
      {#each legend.ticks as tick, i}
        <text x={500 + i * 120} y="128" class="axis-label" text-anchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>{fmt.format(tick)}{metricInfo.unit}</text>
      {/each}
      <text x="500" y="148" class="note">{metric === 'gap' ? 'Linear · centered at zero · percentage points' : metric === 'street' ? 'Linear scale · records per street-km' : 'Shared linear scale · both share maps'}</text>
      <text x="500" y="166" class="axis-label strong">{view === 'phillips' ? 'Phillips vs South Uptown' : metric === 'gap' ? 'Largest gains and losses' : 'Highest values'}</text>
      {#each mapList as h, i (h.name)}
        <text x="500" y={192 + i * 24} class="list-name" class:sel={selected === h.name}>{h.name.length > 24 ? h.name.slice(0, 23) + '…' : h.name}</text>
        <text x="740" y={192 + i * 24} text-anchor="end" class="list-val">{listValue(h)}</text>
      {/each}
      <text x="500" y="370" class="note">{mapNote[0]}<tspan x="500" dy="16">{mapNote[1]}</tspan></text>
      {/if}
      </g>
    </g>

    <!-- HOURS: 3 rule days x 24 clock hours -->
    <g class="layer" class:on={isHours} aria-hidden={!isHours}>
      <text x="40" y="70" class="chart-title">Tow calls by hour · {fmt0.format(story.hours.tows)} calls across {story.hours.storms.length} storms</text>
      <text x="40" y="90" class="note">Darker cells show more calls. Gold outlines mark peaks. Red lines mark rule starts.</text>
      {#each [1, 2, 3] as d}
        {@const counts = story.hours.byDay[String(d)]}
        {@const peak = hourlyPeak(counts)}
        {@const rowY = 120 + (d - 1) * 104}
        <text x={hourLeft - 10} y={rowY + 30} text-anchor="end" class="axis-label big">Day {d}</text>
        <text x={hourLeft - 10} y={rowY + 50} text-anchor="end" class="note">{['routes', 'even side', 'odd side'][d - 1]}</text>
        <g role="group" aria-label={`Day ${d} tow calls by clock hour`}>
        {#each HOUR_ORDER as h, j}
          {@const text = hourReadout(d, h, counts)}
          <rect class="cell" x={hourLeft + j * hourStep} y={rowY} width="24" height="72" fill={ramp(Math.sqrt(counts[h] / hourMax), [22, 62, 104])}
            role="button" tabindex={isHours && d === 1 && j === 0 ? 0 : -1}
            aria-label={text + (peak.hours.includes(h) ? ', peak hour' : '')}
            onpointermove={previewMark} onfocus={() => hover = text} onclick={() => hover = text}
            onkeydown={(event) => moveHour(event, d, j, text)} />
        {/each}
        </g>
        {#each peak.hours as hour}
          <rect class="peak-hour" x={hourLeft + HOUR_ORDER.indexOf(hour) * hourStep + 2} y={rowY + 2} width="20" height="68"
            stroke="#ffcc55" stroke-width="3" fill="none" pointer-events="none" aria-hidden="true"/>
        {/each}
        <text x={148 + (d - 1) * 240} y="507" text-anchor="middle" class="peak-label">Day {d} · {peak.hours.length > 1 ? peak.hours.length + ' tied peaks' : peak.label}</text>
        {@const startCol = HOUR_ORDER.indexOf(d === 1 ? 21 : 8)}
        <line x1={hourLeft + startCol * hourStep - 1} x2={hourLeft + startCol * hourStep - 1} y1={rowY - 6} y2={rowY + 78} stroke="#cc5a61" stroke-width="3" />
        <text x={hourLeft + startCol * hourStep + 3} y={rowY - 9} class="note" fill="#a8343e">{d === 1 ? '9 pm start' : '8 am start'}</text>
        <text x={hourLeft + HOUR_ORDER.length * hourStep + 5} y={rowY + 25} class="list-val">{fmt0.format(firstHoursShare(counts, d))}%</text>
        <text x={hourLeft + HOUR_ORDER.length * hourStep + 5} y={rowY + 43} class="note">in first</text>
        <text x={hourLeft + HOUR_ORDER.length * hourStep + 5} y={rowY + 62} class="note">4 hours</text>
      {/each}
      {#each HOUR_ORDER as h, j}{#if j % 3 === 0}<text x={hourLeft + j * hourStep + 12} y="448" text-anchor="middle" class="axis-label">{hourLabel(h)}</text>{/if}{/each}
      <text x="396" y="472" text-anchor="middle" class="note">clock hour (6 am → 5 am the next morning)</text>
      <text x="396" y="532" text-anchor="middle" class="note">Call times are available for {story.hours.storms.length} of {story.storms.length} storms. Times refer to the start of each hour.</text>
    </g>

    <!-- TYPES: star glyph + street share vs tow shares -->
    <g class="layer" class:on={isTypes} aria-hidden={!isTypes}>
      <text x="40" y="70" class="chart-title">Five neighborhood types: share of streets vs share of tows</text>
      <rect x="330" y="82" width="12" height="12" fill="#c9d3dd" /><text x="348" y="93" class="note">streets</text>
      <rect x="410" y="82" width="12" height="12" fill="#2f7db8" /><text x="428" y="93" class="note">snow tows</text>
      <rect x="506" y="82" width="12" height="12" fill="#8a9bad" /><text x="524" y="93" class="note">police-stop tows</text>
      {#each [0, 25, 50] as t}<line x1={tx(t)} x2={tx(t)} y1="104" y2="504" class="grid" /><text x={tx(t)} y="516" text-anchor="middle" class="axis-label">{t}%</text>{/each}
      <g role="group" aria-label="Five neighborhood types">
      {#each story.neighborhoodTypes as t, i (t.type)}
        {@const rowY = 112 + i * 80}
        {@const pts = starPoints(t, 64, rowY + 34, 30, typeAxes)}
        <g role="button" class="type-row" tabindex={isTypes && i === 0 ? 0 : -1} aria-label={typeReadout(t)}
          onfocus={() => hover = typeReadout(t)} onpointermove={previewMark}
          onclick={() => hover = typeReadout(t)}
          onkeydown={(event) => {
            arrowNav(event);
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); hover = typeReadout(t); }
          }}>
          <rect x="30" y={rowY - 4} width="710" height="76" fill="transparent" />
          {#each pts as p}<line x1="64" y1={rowY + 34} x2={p.ax} y2={p.ay} stroke="#dbe6ee" />{/each}
          <polygon points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill={tint(typeColor[t.type], 0.55)} stroke={typeColor[t.type]} stroke-width="2" />
          <text x="108" y={rowY + 24} class="list-name" font-weight="700" fill={typeColor[t.type]}>{t.type}</text>
          <text x="108" y={rowY + 42} class="note">{t.neighborhoods} areas · e.g. {t.examples.slice(0, 2).join(', ').replace("Steven's Square - Loring Heights", 'Steven’s Square')}</text>
          <text x="108" y={rowY + 58} class="note">{fmt.format(t.perStreetKm)} snow tows per street-km</text>
          {#each [['streetShare', '#c9d3dd'], ['snowShare', '#2f7db8'], ['ordinaryShare', '#8a9bad']] as [key, color], j}
            <rect class="grow-x-left" class:shown={isTypes} style={`transition-delay:${isTypes ? (i * 3 + j) * 40 : 0}ms`}
              x={tx(0)} y={rowY + 8 + j * 19} width={tx(t[key]) - tx(0)} height="15" fill={color} />
            <text x={tx(t[key]) + 5} y={rowY + 20 + j * 19} class="note" font-weight={key === 'snowShare' ? 700 : 400} fill={key === 'snowShare' ? '#0b1d32' : '#5a6f86'}>{fmt0.format(t[key])}%</text>
          {/each}
        </g>
      {/each}
      </g>
      <text x="22" y="532" class="note">Outer limits clockwise from top · {typeAxes.map((a) => `${a.label} ${a.max}${a.unit}`).join(' · ')}</text>
    </g>

    <!-- DUMBBELL -->
    <g class="layer" class:on={isDumbbell} aria-hidden={!isDumbbell}>
      <text x="40" y="70" class="chart-title">Share of snow tows vs share of police-stop tows · largest differences</text>
      <circle cx="300" cy="96" r="6" fill="#2c78b2" /><text x="312" y="101" class="axis-label">snow share</text>
      <circle cx="420" cy="96" r="5.5" fill="#ffffff" stroke="#3a4656" stroke-width="2.5" /><text x="432" y="101" class="axis-label">police-stop share</text>
      {#each [0, 5, 10] as t}<line x1={dx(t)} x2={dx(t)} y1="114" y2="500" class="grid" /><text x={dx(t)} y="518" text-anchor="middle" class="axis-label">{t}%</text>{/each}
      {#each movers as h, i (h.name)}
        {@const yy = 136 + i * 36 + (i >= 6 ? 18 : 0)}
        <g class="row" class:sel={selected === h.name} role="button" tabindex={isDumbbell ? 0 : -1} aria-label={readoutFor(h.name)}
          onpointermove={previewMark} onfocus={() => hover = readoutFor(h.name)}
          onclick={() => pick(h.name)} onkeydown={(e) => keyPick(e, h.name)}>
          <rect x="40" y={yy - 16} width="700" height="32" fill="transparent" />
          <line x1={dx(0)} x2="700" y1={yy} y2={yy} class="guide" />
          <text x="284" y={yy + 5} text-anchor="end" class="row-name">{h.name.replace("Steven's Square - Loring Heights", 'Steven’s Square–Loring Hts')}</text>
          <line x1={dx(Math.min(h.snowShare, h.ordinaryShare))} x2={dx(Math.max(h.snowShare, h.ordinaryShare))} y1={yy} y2={yy} stroke={h.gap >= 0 ? '#2c78b2' : '#3a4656'} stroke-width="2" stroke-linecap="round" />
          <circle cx={dx(h.ordinaryShare)} cy={yy} r="6" fill="#ffffff" stroke="#3a4656" stroke-width="2.5" />
          <circle cx={dx(h.snowShare)} cy={yy} r="7" fill="#2c78b2" />
          <text x="740" y={yy + 5} text-anchor="end" class="row-val" fill={h.gap >= 0 ? '#1f5a8a' : '#3a4656'}>{signed(h.gap)}</text>
        </g>
      {/each}
      <line x1="40" x2="740" y1="352" y2="352" class="dash" />
    </g>

    <!-- SCATTER (dots travel from map centroids) -->
    <g class="layer on dots" aria-hidden={!isScatter}>
      <g class="fade" class:shown={isScatter}>
        <text x={compact ? 48 : 80} y={compact ? 66 : 70} class="chart-title">Snow tows per street-km vs {xAttr[xKey].replace(' (%)', '')}</text>
        {#each yTicks as t}<line x1="80" x2={sr} y1={scatter.y(t)} y2={scatter.y(t)} class="grid" /><text x="72" y={scatter.y(t) + 4} text-anchor="end" class="axis-label">{t}</text>{/each}
        {#each scatter.xTicks as t}<text x={scatter.x(t)} y={sb + (compact ? 24 : 20)} text-anchor="middle" class="axis-label">{t}%</text>{/each}
        {#each Array.from({ length: scatter.xMax / 5 + 1 }, (_, i) => i * 5) as t}<line x1={scatter.x(t)} x2={scatter.x(t)} y1={sb} y2={sb - (t % (scatter.xTicks[1] ?? 20) === 0 ? 7 : 4)} class="tick" />{/each}
        <line x1="80" x2={sr} y1={sb} y2={sb} class="floor" />
        <!-- F8 plumb lines sit behind the dots, one per labeled neighborhood -->
        {#each labeled as p (p.name)}<line x1={p.x} x2={p.x} y1={p.y + p.r} y2={sb} class="plumb" />{/each}
        <text x={(80 + sr) / 2} y={sb + (compact ? 48 : 44)} text-anchor="middle" class="axis-label strong">{xAttr[xKey]}</text>
        <text x="80" y="88" class="note">y: square-root scale{compact ? '' : ` · size = residents · color = ${colorBy === 'type' ? 'neighborhood type' : 'snow minus police-stop share'}`}</text>
      </g>
      {#each areas as a (a.name)}
        {@const p = scatterByName.get(a.name)}
        {#if p}
          <circle class="dot" r={p.r} fill={dotColor(p.row)}
            stroke={selected === a.name ? '#cc5a61' : '#ffffff'} stroke-width={selected === a.name ? 3 : 1}
            style={`transform:translate(${isScatter ? p.x : a.cx}px, ${isScatter ? p.y : a.cy}px);opacity:${isScatter ? 0.88 : 0};pointer-events:${isScatter ? 'auto' : 'none'}`}
            role="button" tabindex={isScatter && a.name === dotStop ? 0 : -1} aria-label={readoutFor(a.name)}
            onpointermove={previewMark} onfocus={() => hover = readoutFor(a.name)}
            onclick={() => pick(a.name)} onkeydown={(e) => keyPick(e, a.name)} />
        {/if}
      {/each}
      <g class="fade" class:shown={view === 'scatter-notes' || (isScatter && selected)}>
        {#each dotLabels as l (l.name)}<text x={l.x} y={l.y} text-anchor={l.anchor} class="dot-label">{l.label}</text>{/each}
      </g>
      {#if !compact}
      <g class="fade" class:shown={isScatter}>
        <text x={sx} y="110" class="axis-label strong">ρ with tows per street-km</text>
        <text x={sx} y="128" class="note">dot = ρ, bar = 95% interval</text>
        {#each story.associations as a, i (a.key)}
          {@const ax = linear(-0.4, 0.8, sx, 740)}
          <text x={sx} y={160 + i * 44} class="note">{assocLabel(a)}</text>
          <path d={`M${ax(a.low)} ${166 + i * 44}v12M${ax(a.low)} ${172 + i * 44}H${ax(a.high)}M${ax(a.high)} ${166 + i * 44}v12`} fill="none" stroke={a.key === 'street_km' ? '#9fb2c4' : '#2c78b2'} stroke-width="1.6" />
          <circle cx={ax(a.rho)} cy={172 + i * 44} r="4.5" fill={a.key === 'street_km' ? '#8a9bad' : '#0b1d32'} />
          <text x="740" y={164 + i * 44} text-anchor="end" class="list-val">{rho(a.rho)}</text>
        {/each}
        <line x1={linear(-0.4, 0.8, sx, 740)(0)} x2={linear(-0.4, 0.8, sx, 740)(0)} y1="140" y2="420" class="dash" />
        {#if colorBy === 'type'}
          {#each TYPE_ORDER as t, i}<circle cx={sx + 6} cy={436 + i * 18} r="6" fill={typeColor[t]} /><text x={sx + 18} y={440 + i * 18} class="note">{t.replace(' / family', '')}</text>{/each}
        {:else}
          <g>
            <text x={sx} y="436" class="note">snow − police-stop share</text>
            {#each GAP_KEY as [color, label], i}<circle cx={sx + 6} cy={452 + i * 22} r="6" fill={color} /><text x={sx + 18} y={456 + i * 22} class="note">{label}</text>{/each}
          </g>
        {/if}
      </g>
      {/if}
    </g>

    <!-- POVERTY GROUPS -->
    <g class="layer" class:on={isGroups} aria-hidden={!isGroups}>
      <text x={compact ? 28 : 70} y="70" class="chart-title">Five poverty groups ({Math.min(...groupSizes)}–{Math.max(...groupSizes)} neighborhoods each)</text>
      {#each [0, 10, 20, 30, 40] as t}<line x1="70" x2={sr} y1={gy(t)} y2={gy(t)} class="grid" /><text x="62" y={gy(t) + 4} text-anchor="end" class="axis-label">{t}%</text>{/each}
      {#each story.povertyGroups as g, i (g.group)}
        {@const gx = 84 + i * gw}
        {#each [['streetShare', '#8fa9c0'], ['snowShare', '#2c78b2'], ['ordinaryShare', '#3a4656']] as [key, color], j}
          <rect class="grow-y" class:shown={isGroups} style={`transition-delay:${isGroups ? (i * 3 + j) * 40 : 0}ms`}
            x={gx + j * 24 + (j === 0 ? 0.75 : 0)} y={gy(g[key])} width={j === 0 ? 20.5 : 22} height={gb - gy(g[key])} rx="3"
            fill={j === 0 ? '#ffffff' : color} stroke={j === 0 ? '#8fa9c0' : 'none'} stroke-width="1.5" />
        {/each}
        <text x={gx + 35} y={gy(g.snowShare) - 6} text-anchor="middle" class="list-val halo">{fmt0.format(g.snowShare)}%</text>
        <text x={gx + 35} y={gb + 20} text-anchor="middle" class="axis-label strong">{groupNames[i]}</text>
        <text x={gx + 35} y={gb + (compact ? 40 : 37)} text-anchor="middle" class="note">{fmt0.format(g.povertyMin)}–{fmt0.format(g.povertyMax)}%{compact ? '' : ' poor'}</text>
      {/each}
      {#if !compact}
      <g>
        <rect x={sx + 0.75} y="100.75" width="10.5" height="10.5" rx="3" fill="#ffffff" stroke="#8fa9c0" stroke-width="1.5" /><text x={sx + 18} y="111" class="note">share of streets</text>
        <rect x={sx} y="122" width="12" height="12" rx="3" fill="#2c78b2" /><text x={sx + 18} y="133" class="note">share of snow tows</text>
        <rect x={sx} y="144" width="12" height="12" rx="3" fill="#3a4656" /><text x={sx + 18} y="155" class="note">share of police-stop tows</text>
        <text x={sx} y="196" class="axis-label strong">Snow tows per street-km</text>
        {#each story.povertyGroups as g, i (g.group)}
          <text x={sx} y={222 + i * 24} class="list-name">{groupNames[i]}</text>
          <text x="740" y={222 + i * 24} text-anchor="end" class="list-val">{fmt.format(g.perStreetKm)}</text>
        {/each}
        <text x={sx} y="370" class="note">Peak: the {groupNames[peakGroup.group - 1].toLowerCase()} group</text>
        <text x={sx} y="386" class="note">({fmt0.format(peakGroup.povertyMin)}–{fmt0.format(peakGroup.povertyMax)}% poverty).</text>
      </g>
      <text x="70" y="512" class="note">{story.povertyGroupsNote}</text>
      {/if}
    </g>
  </svg>
  </div>
  {#if compact}<MobileStoryDetails {onevent} {story} view={requestedView} {selected} {onselect} {xKey} {colorBy} />{/if}
  {#if isMap}<p class="map-scale-note">{metric === 'snow' || metric === 'ordinary' ? `Both share maps use the same 0–${scales.share}% range and colors. Snow: 5,355 mapped records from nine events. Comparison: ${fmt0.format(story.totals.ordinaryTows)} winter police-stop tows, not all ordinary towing.` : metric === 'gap' ? 'Difference in percentage points: snow share minus police-stop tow share. Blue is positive, orange is negative; zero is neutral.' : 'Street intensity uses public street centerline length, not parkable curb length.'} Pale gray means unavailable data.</p>{/if}
  <p class="source-line">Source · {source}</p>
  <figcaption class="readout">{hover || (selected && (isGlyph || isScatter || isMap || isDumbbell) ? readoutFor(selected) :
      isHours || isTypes ? 'Tab into the chart, then use arrow keys to read exact values.' :
      'Hover, tap or tab to any mark for its exact values.')}</figcaption>
</figure>

<style>
  .cell:focus-visible,.type-row:focus-visible > rect:first-child{outline:none;stroke:#a8343e;stroke-width:3px}
  .cell:focus-visible{stroke:#0b1d32;outline:2px solid white;outline-offset:-5px}
  .source-line { margin: 8px 0 0; font-size: 12px; color: #415b70; }
  .map-scale-note { font-size: 13px; line-height: 1.5; color: #38566d; margin: 8px 0; }
  .story-graphic { margin: 0; background: #ffffff; border: 1px solid #d5e2ec; border-radius: 10px; padding: 10px 12px 12px; }
  .replay-reset .layer, .replay-reset .fade, .replay-reset .grow-x, .replay-reset .grow-y, .replay-reset .grow-x-left, .replay-reset .column, .replay-reset .area, .replay-reset .dot { transition:none!important; }
  .chart-viewport { min-width:0; }
  .chart-viewport:focus-visible { outline:3px solid #a8343e;outline-offset:2px; }
  .chart-pan-hint { font-size:14px;line-height:1.5;color:#38566d; }
  svg { width: 100%; height: auto; display: block; overflow: hidden; }
  @media(max-width:900px) {
    .wide-chart { overflow-x:auto;overscroll-behavior-x:contain; }
    .wide-chart svg { width:760px;min-width:760px;max-width:none; }
    .readout,.map-scale-note { font-size:14px;line-height:1.6;overflow-wrap:anywhere; }
    .story-graphic { min-width:0; }
  }
  .layer { opacity: 0; transition: opacity 500ms ease; pointer-events: none; }
  .layer.on { opacity: 1; pointer-events: auto; }
  .dots { pointer-events: auto; }
  .fade { opacity: 0; transition: opacity 500ms ease 150ms; }
  .fade.shown { opacity: 1; }
  .fade:not(.shown) { pointer-events: none; }
  .grow-x { transform-box: fill-box; transform-origin: right center; transform: scaleX(0); transition: transform 700ms ease; }
  .grow-x.shown { transform: scaleX(1); }
  .grow-y { transform-box: fill-box; transform-origin: center bottom; transform: scaleY(0); transition: transform 650ms ease; }
  .grow-y.shown { transform: scaleY(1); }
  .grow-x-left { transform-box: fill-box; transform-origin: left center; transform: scaleX(0); transition: transform 650ms ease; }
  .grow-x-left.shown { transform: scaleX(1); }
  .cell:hover { stroke: #cc5a61; stroke-width: 2; }
  .pie { cursor: pointer; outline: none; }
  .pie:hover path { stroke: #0b1d32; }
  .column { transform-box: view-box; transform-origin: 0 430px; transform: scaleY(0); transition: transform 650ms cubic-bezier(.2,.7,.2,1); }
  .column.grown { transform: scaleY(1); }
  .column:hover rect:not(.hit) { filter: brightness(1.15); }
  .area { transition: fill 600ms ease; cursor: pointer; outline: none; }
  .area:hover, .area:focus-visible { stroke: #0b1d32; stroke-width: 2; }
  /* Keyboard focus is an outline ring, so it never looks like the (ink-stroke / tinted-row) selection. */
  .area:focus-visible, .dot:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .row:focus-visible rect { stroke: var(--focus); stroke-width: 3; }
  .dot { transition: transform 900ms cubic-bezier(.3,.7,.2,1), opacity 500ms ease; cursor: pointer; outline: none; }
  .dot:hover, .dot:focus-visible { stroke: #0b1d32; stroke-width: 2.5; }
  .row { cursor: pointer; outline: none; }
  .row:hover rect, .row.sel rect { fill: #f3f7fb; }
  .row.sel .row-name { font-weight: 700; }
  /* lieflat grammar, colored: hairlines ×1.8 so they survive on white; dashed grid, ink floor, plumb lines and leaders. */
  .grid { stroke: #d6e2ec; stroke-width: 1; stroke-dasharray: 2 4; }
  .floor { stroke: #8fa9c0; stroke-width: 1; }
  .tick { stroke: #9fb2c4; stroke-width: 1; }
  .guide { stroke: #e3ebf1; stroke-width: 1; }
  .plumb { stroke: #8fa9c0; stroke-width: 1; }
  .leader { stroke: #8fa9c0; stroke-width: 1; }
  .dash { stroke: #8a9bad; stroke-width: 1; stroke-dasharray: 4 4; }
  .mean { stroke: #0b1d32; stroke-width: 1.5; stroke-dasharray: 6 4; }
  text { font-family: 'Geist', sans-serif; fill: #2b3f55; font-variant-numeric: tabular-nums; }
  .chart-title { font: 600 15px 'Geist', sans-serif; fill: #0b1d32; }
  .axis-label { font-size: 12px; font-weight: 600; fill: #4a6278; }
  .axis-label.big { font: 600 18px 'Geist', sans-serif; fill: #0b1d32; }
  .axis-label.strong { font-weight: 700; fill: #0b1d32; }
  .bar-text { font-size: 13px; fill: #2b3f55; }
  .peak-label { font: 650 15px 'Geist', sans-serif; fill: #163e68; }
  .note { font-size: 11.5px; fill: #4a6278; }
  .annot { font-size: 13px; font-weight: 700; font-style: italic; fill: #0b1d32; paint-order: stroke; stroke: #ffffff; stroke-width: 4px; }
  .annot.accent { font: 600 22px 'Geist', sans-serif; font-style: normal; fill: #1f5a8a; }
  .list-name { font-size: 13px; fill: #0b1d32; }
  .list-name.sel { font-weight: 700; fill: #1f5a8a; }
  .list-val { font-size: 13px; font-weight: 700; fill: #0b1d32; }
  .halo { paint-order: stroke; stroke: #ffffff; stroke-width: 3px; }
  .row-name { font-size: 13px; fill: #0b1d32; }
  .row-val { font-size: 13px; font-weight: 700; }
  .dot-label { font-size: 12px; font-weight: 700; fill: #0b1d32; paint-order: stroke; stroke: #ffffff; stroke-width: 3px; }
  .legend-bar { height: 12px; border-radius: 99px; margin-top: 8px; }
  .readout { min-height: 22px; margin-top: 8px; padding-top: 8px; border-top: 1px solid #e7eef4; font-size: 13px; color: #243b52; }
  /* The SVG scales to ~0.48× at 390px; lift the text so nothing renders below ~7px (lieflat minimum 6.5px). */
  @media (max-width: 700px) {
    .story-graphic { padding: 8px 6px; border-radius: 16px; }
    .chart-title { font-size: 19px; }
    .axis-label { font-size: 16px; }
    .axis-label.big { font-size: 22px; }
    .note { font-size: 15.2px; }
    .bar-text, .row-name, .row-val { font-size: 17px; }
    .list-val { font-size: 15.2px; }
    .annot { font-size: 16px; }
    /* Cropped views scale to ~0.64×: 18px here is ~11.5px on a 390px screen. */
    /* The viewBox changes with the view, so the outgoing layer must not fade at the new scale. */
    .layer:not(.on), .fade:not(.shown) { transition: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .layer, .fade, .grow-x, .grow-y, .grow-x-left, .column, .area, .dot { transition: none !important; }
  }
</style>
