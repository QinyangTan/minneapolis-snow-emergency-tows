<script lang="ts">
  import { onMount } from 'svelte';
  import MobileStoryDetails from './MobileStoryDetails.svelte';
  import { comparisonScales, mapColor, mapLegend } from './mapScales.mjs';
  import { geoMercator, geoPath } from 'd3-geo';
  import {
    W, H, DAY_COLORS, PHILLIPS, stormLayout, mean, snowColor, gapCategory, ramp, diverging,
    scatterLayout, topMovers, linear, fmt, fmt0, X_ATTRIBUTES,
    TYPE_ORDER, TYPE_COLORS, HOUR_ORDER, hourLabel, firstHoursShare, pieSlices, STAR_AXES, starPoints
  } from './storyModel.mjs';

  type Props = {
    story: any;
    geography: any;
    view: string;
    replayToken?: number;
    xKey?: string;
    colorBy?: 'type' | 'gap';
    selected?: string | null;
    onselect?: (name: string) => void;
    onevent?: (id:string)=>void;
  };
  let { story, geography, view: requestedView, replayToken = 0, xKey = 'noVehicle', colorBy = 'type', selected = null, onevent = () => {}, onselect = () => {} }: Props = $props();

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
  $effect(() => { requestedView; hover = ''; });
  const dayColor = DAY_COLORS as Record<number, string>;
  const xAttr = X_ATTRIBUTES as Record<string, string>;
  const signed = (v: number, digits = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(digits);
  const rho = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

  const GAP_COLORS = { gain: '#2f7db8', loss: '#c4703f', flat: '#c9d3dd' };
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
  // ---------- dumbbell
  const movers = $derived(topMovers(story.neighborhoods));
  const dx = linear(0, 12, 300, 700);

  // ---------- scatter
  const scatter = $derived(scatterLayout(story.neighborhoods, xKey));
  const scatterByName = $derived(new Map<string, any>(scatter.points.map((p: any) => [p.name, p])));
  const yTicks = [0, 1, 5, 10, 20, 30];
  const noteNames = ["Steven's Square - Loring Heights", 'East Bde Maka Ska', 'South Uptown', 'Marcy Holmes', 'Camden Industrial', 'Jordan'];

  // ---------- poverty groups
  const gy = linear(0, 45, 450, 100);
  const groupNames = ['Richest fifth', 'Second', 'Middle', 'Fourth', 'Poorest fifth'];

  const hourMax = $derived(Math.max(...Object.values(story.hours.byDay as Record<string, number[]>).flat()));
  const tx = linear(0, 50, 330, 690);
  function typeReadout(t: any) {
    return `${t.type} · ${t.neighborhoods} neighborhoods · ${fmt.format(t.streetShare)}% of streets · ${fmt.format(t.snowShare)}% of snow tows · ${fmt.format(t.ordinaryShare)}% of police-stop tows · renters ${fmt0.format(t.renters)}%, no car ${fmt0.format(t.noVehicle)}%, poverty ${fmt0.format(t.poverty)}%, age 18–24 ${fmt0.format(t.age1824)}%`;
  }
  function readoutFor(name: string) {
    const h: any = byName.get(name);
    if (!h) return name;
    return `${name}${h.type ? ' (' + h.type.toLowerCase() + ')' : ''} · snow share ${fmt.format(h.snowShare)}% · police-stop share ${fmt.format(h.ordinaryShare)}% · gap ${signed(h.gap)} pp · ${fmt.format(h.perStreetKm ?? 0)} snow tows per street-km`;
  }
  function stormReadout(c: any) {
    return `${c.name} · ${monthFmt.format(new Date(c.start))} · ${fmt0.format(c.tows)} tows (Day 1 ${c.day1}, Day 2 ${c.day2}, Day 3 ${c.day3}) · ${fmt.format(c.snowMm / 10)} cm of snow`;
  }
  function pick(name: string) { onselect(name); hover = readoutFor(name); }
  function keyPick(event: KeyboardEvent, name: string) {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(name); }
  }
</script>

<figure class="story-graphic" class:replay-reset={replaying}>
  {#if compact && !mapLayout}<p class="chart-pan-hint">Swipe across the chart for full-size labels. Exact values are below.</p>{/if}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to pan the full-size chart.) -->
  <div class="chart-viewport" class:wide-chart={compact && !mapLayout} tabindex={compact && !mapLayout ? 0 : undefined} role="region" aria-label="Chart viewport">
  <svg viewBox={`0 0 ${compact && mapLayout ? 480 : W} ${H}`} role="group" aria-label={`Scroll story chart: ${view}`}>
    <!-- YEAR BARS -->
    <g class="layer" class:on={isYear} aria-hidden={!isYear}>
      <text x="130" y="70" class="chart-title">Public-street tows per year · snow-emergency slice</text>
      {#each story.annual as a, i (a.year)}
        {@const share = a.snowTows / a.publicStreetTows * 100}
        <g>
          <text x="112" y={150 + i * 110 + 34} class="axis-label big" text-anchor="end">{a.year}</text>
          <rect x="130" y={150 + i * 110} width={yearX(100) - 130} height="56" fill="#dbe6ee" />
          <rect class="grow-x" class:shown={view === 'year-slice'} x={yearX(100 - share)} y={150 + i * 110}
            width={yearX(share) - 130} height="56" fill={a.year === 2025 ? '#cc5a61' : '#2f7db8'} />
          <text x="140" y={150 + i * 110 + 34} class="bar-text">{fmt0.format(a.publicStreetTows)} tows</text>
          <text class="fade" class:shown={view === 'year-slice'} x={yearX(100 - share) - 8} y={150 + i * 110 + 34} text-anchor="end"
            font-weight="700" fill={a.year === 2025 ? '#a8343e' : '#1f5a8a'}>{fmt.format(share)}% snow</text>
        </g>
      {/each}
      <text x="130" y="500" class="note">Source: City Traffic &amp; Parking Services reports. 2025: {fmt0.format(story.annual[2].snowTows)} snow tows in {story.annual[2].snowEvents} storms.</text>
    </g>

    <!-- STORM TIMELINE -->
    <g class="layer" class:on={isStorms} aria-hidden={!isStorms}>
      <text x="70" y="70" class="chart-title">Tows per storm by rule day · 29 clean storms in date order</text>
      {#each [0, 500, 1000, 1500, 2000] as t}
        <line x1="70" x2="740" y1={stormGeo.y(t)} y2={stormGeo.y(t)} class="grid" />
        <text x="62" y={stormGeo.y(t) + 4} text-anchor="end" class="axis-label">{fmt0.format(t)}</text>
      {/each}
      {#each stormGeo.columns as c, i (c.id)}
        <g class="column" class:grown={isStorms} style={`transition-delay:${isStorms ? i * 18 : 0}ms`}
          role="button" tabindex={isStorms ? 0 : -1} aria-label={stormReadout(c)}
          onmouseenter={() => hover = stormReadout(c)} onfocus={() => hover = stormReadout(c)} onclick={() => onevent(c.id)} onkeydown={(event) => {if(event.key==='Enter'||event.key===' '){event.preventDefault();onevent(c.id);}}}>
          {#each c.segments as s}<rect x={c.x} y={s.y} width={c.width} height={s.h} fill={dayColor[s.day]} />{/each}
          <rect class="hit" x={c.x - 2} y="100" width={c.width + 4} height="330" fill="transparent" />
        </g>
        <rect class="fade" class:shown={view === 'storms-snow'} x={c.x} y="440" width={c.width} height="12" fill={snowColor(c.snowMm)} />
      {/each}
      {#if stormGeo.gapX}
        <line x1={stormGeo.gapX} x2={stormGeo.gapX} y1="300" y2="470" class="dash" />
        <text x={stormGeo.gapX} y="488" text-anchor="middle" class="note">3 storms quarantined</text>
      {/if}
      {#each seasonTicks as [w, x], i}<text x={x} y={(view === 'storms-snow' ? 470 : 452) + (w === '2025/26' ? 14 : 0)} text-anchor="middle" class="axis-label">{w}</text>{/each}
      <g class="fade" class:shown={view === 'storms-avg' || view === 'storms-snow'}>
        <line x1={early[0]?.x} x2={early.at(-1)?.x + early.at(-1)?.width} y1={stormGeo.y(earlyMean)} y2={stormGeo.y(earlyMean)} class="mean" />
        <line x1={late[0]?.x} x2={late.at(-1)?.x + late.at(-1)?.width} y1={stormGeo.y(lateMean)} y2={stormGeo.y(lateMean)} class="mean" />
        <text x={early[6]?.x} y={stormGeo.y(earlyMean) - 72} class="annot">avg {fmt0.format(earlyMean)} per storm · 2015–20</text>
        <text x={late[0]?.x} y={stormGeo.y(lateMean) - 70} class="annot">avg {fmt0.format(lateMean)} · 2022–25</text>
        <text x={late[0]?.x} y={stormGeo.y(lateMean) - 48} class="annot accent">−{fmt0.format((1 - lateMean / earlyMean) * 100)}%</text>
      </g>
      <g class="fade" class:shown={view === 'storms-snow'}>
        <text x="62" y="450" text-anchor="end" class="axis-label">snow</text>
        <text x="70" y="512" class="note">Snowfall bins (cm, Day 1 + two days before): &lt;13 · 13–20 · 20–27 · &gt;27. Darker = more snow. ρ(snowfall, tows) = {rho(story.totals.snowfallSpearman)}.</text>
      </g>
      <g class="legend-days">
        {#each [1, 2, 3] as d}<rect x={70 + (d - 1) * 150} y="84" width="12" height="12" fill={dayColor[d]} /><text x={88 + (d - 1) * 150} y="95" class="axis-label">{['Day 1 · routes', 'Day 2 · even side', 'Day 3 · odd side'][d - 1]}</text>{/each}
      </g>
    </g>

    <!-- MAP -->
    <g class="layer" class:on={isMap || isGlyph} aria-hidden={!(isMap || isGlyph)}>
      {#each areas as a (a.name)}
        <path class="area" d={a.d} fill={isGlyph ? (a.row?.type ? tint(typeColor[a.row.type], 0.42) : '#eef2f6') : fillFor(a.row)}
          stroke={selected === a.name || (view === 'phillips' && (PHILLIPS.includes(a.name) || a.name === 'South Uptown')) ? '#cc5a61' : '#ffffff'}
          stroke-width={selected === a.name || (view === 'phillips' && (PHILLIPS.includes(a.name) || a.name === 'South Uptown')) ? 3 : 0.8}
          role="button" tabindex={isMap || isGlyph ? 0 : -1} aria-label={readoutFor(a.name)}
          onmouseenter={() => hover = readoutFor(a.name)} onfocus={() => hover = readoutFor(a.name)}
          onclick={() => pick(a.name)} onkeydown={(e) => keyPick(e, a.name)} />
      {/each}
      <g class="fade" class:shown={isGlyph}>
        {#each areas as a (a.name)}
          {@const days = a.props?.days}
          {#if days && a.row?.snowTows}
            {@const r = 2.5 + 15.5 * Math.sqrt(a.row.snowTows / 577)}
            <g class="pie" role="button" tabindex={isGlyph ? 0 : -1} aria-label={readoutFor(a.name)}
              onmouseenter={() => hover = readoutFor(a.name)} onfocus={() => hover = readoutFor(a.name)}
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
      <text x="500" y="70" class="chart-title">{view === 'phillips' ? 'Snow tows per street-km' : metricInfo.title}</text>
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
        <text x="740" y={192 + i * 24} text-anchor="end" class="list-val">
          {#if view === 'phillips'}{fmt0.format(h.snowTows)} tows{:else if metric === 'gap'}{signed(h.gap)} pp{:else}{fmt.format(h[metricInfo.key])}{metricInfo.unit}{/if}
        </text>
      {/each}
      <text x="500" y="370" class="note wrap">
        {#if view === 'phillips'}Similar density and renter share,<tspan x="500" dy="16">very different snow-tow counts.</tspan>{:else if metric === 'gap'}Snow share minus police-stop share.<tspan x="500" dy="16">Compare where, not how many.</tspan>{:else}Click a neighborhood to follow it<tspan x="500" dy="16">through the story and dashboard.</tspan>{/if}
      </text>
      </g>
    </g>

    <!-- HOURS: 3 rule days x 24 clock hours -->
    <g class="layer" class:on={isHours} aria-hidden={!isHours}>
      <text x="40" y="70" class="chart-title">Snow tows by hour of the day, {fmt0.format(story.hours.tows)} tows from {story.hours.storms.length} storms</text>
      <text x="40" y="90" class="note">Darker = more tows in that hour. Red line = when that day’s parking rule starts.</text>
      {#each [1, 2, 3] as d}
        {@const counts = story.hours.byDay[String(d)]}
        {@const rowY = 120 + (d - 1) * 104}
        <text x="96" y={rowY + 30} text-anchor="end" class="axis-label big">Day {d}</text>
        <text x="96" y={rowY + 50} text-anchor="end" class="note">{['routes', 'even side', 'odd side'][d - 1]}</text>
        {#each HOUR_ORDER as h, j}
          <rect class="cell" x={110 + j * 25} y={rowY} width="24" height="72" fill={ramp(Math.sqrt(counts[h] / hourMax), [22, 62, 104])}
            role="button" tabindex={isHours ? 0 : -1} aria-label={`Day ${d}, ${hourLabel(h)}: ${fmt0.format(counts[h])} tows`}
            onmouseenter={() => hover = `Day ${d} · ${hourLabel(h)}–${hourLabel((h + 1) % 24)} · ${fmt0.format(counts[h])} tows (${fmt.format(100 * counts[h] / counts.reduce((a: number, b: number) => a + b, 0))}% of Day ${d})`}
            onfocus={() => hover = `Day ${d} · ${hourLabel(h)} · ${fmt0.format(counts[h])} tows`} />
        {/each}
        {@const startCol = HOUR_ORDER.indexOf(d === 1 ? 21 : 8)}
        <line x1={110 + startCol * 25 - 1} x2={110 + startCol * 25 - 1} y1={rowY - 6} y2={rowY + 78} stroke="#cc5a61" stroke-width="3" />
        <text x={110 + startCol * 25 + 3} y={rowY - 9} class="note" fill="#a8343e">{d === 1 ? '9 pm start' : '8 am start'}</text>
        <text x="712" y={rowY + 30} class="list-val">{fmt0.format(firstHoursShare(counts, d))}%</text>
        <text x="712" y={rowY + 48} class="note">in first</text>
        <text x="712" y={rowY + 62} class="note">4 hours</text>
      {/each}
      {#each HOUR_ORDER as h, j}{#if j % 3 === 0}<text x={110 + j * 25 + 12} y="448" text-anchor="middle" class="axis-label">{hourLabel(h)}</text>{/if}{/each}
      <text x="410" y="472" text-anchor="middle" class="note">clock hour (6 am → 5 am the next morning)</text>
      <text x="40" y="508" class="note">Only older storm layers keep the time of day ({story.hours.storms.length} of 29 storms). Day 1 runs overnight, so its 10 pm–2 am peak sits on the right.</text>
    </g>

    <!-- TYPES: star glyph + street share vs tow shares -->
    <g class="layer" class:on={isTypes} aria-hidden={!isTypes}>
      <text x="40" y="70" class="chart-title">Five neighborhood types: share of streets vs share of tows</text>
      <rect x="330" y="82" width="12" height="12" fill="#c9d3dd" /><text x="348" y="93" class="note">streets</text>
      <rect x="410" y="82" width="12" height="12" fill="#2f7db8" /><text x="428" y="93" class="note">snow tows</text>
      <rect x="506" y="82" width="12" height="12" fill="#8a9bad" /><text x="524" y="93" class="note">police-stop tows</text>
      {#each [0, 25, 50] as t}<line x1={tx(t)} x2={tx(t)} y1="104" y2="504" class="grid" /><text x={tx(t)} y="516" text-anchor="middle" class="axis-label">{t}%</text>{/each}
      {#each story.neighborhoodTypes as t, i (t.type)}
        {@const rowY = 112 + i * 80}
        {@const pts = starPoints(t, 64, rowY + 34, 30)}
        <g role="button" tabindex={isTypes ? 0 : -1} aria-label={typeReadout(t)}
          onmouseenter={() => hover = typeReadout(t)} onfocus={() => hover = typeReadout(t)}>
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
      <text x="40" y="536" class="note">Star spokes (clockwise from top): {STAR_AXES.map((a) => a.label).join(' · ')}</text>
    </g>

    <!-- DUMBBELL -->
    <g class="layer" class:on={isDumbbell} aria-hidden={!isDumbbell}>
      <text x="40" y="70" class="chart-title">Share of snow tows vs share of police-stop tows · largest swings</text>
      <circle cx="300" cy="96" r="6" fill="#2f7db8" /><text x="312" y="101" class="axis-label">snow share</text>
      <circle cx="420" cy="96" r="6" fill="#8a9bad" /><text x="432" y="101" class="axis-label">police-stop share</text>
      {#each [0, 5, 10] as t}<line x1={dx(t)} x2={dx(t)} y1="114" y2="500" class="grid" /><text x={dx(t)} y="518" text-anchor="middle" class="axis-label">{t}%</text>{/each}
      {#each movers as h, i (h.name)}
        {@const yy = 136 + i * 36 + (i >= 6 ? 18 : 0)}
        <g class="row" class:sel={selected === h.name} role="button" tabindex={isDumbbell ? 0 : -1} aria-label={readoutFor(h.name)}
          onmouseenter={() => hover = readoutFor(h.name)} onfocus={() => hover = readoutFor(h.name)}
          onclick={() => pick(h.name)} onkeydown={(e) => keyPick(e, h.name)}>
          <rect x="40" y={yy - 16} width="700" height="32" fill="transparent" />
          <text x="284" y={yy + 5} text-anchor="end" class="row-name">{h.name.replace("Steven's Square - Loring Heights", 'Steven’s Square–Loring Hts')}</text>
          <line x1={dx(Math.min(h.snowShare, h.ordinaryShare))} x2={dx(Math.max(h.snowShare, h.ordinaryShare))} y1={yy} y2={yy} stroke="#b9d3e6" stroke-width="4" />
          <circle cx={dx(h.ordinaryShare)} cy={yy} r="7" fill="#8a9bad" />
          <circle cx={dx(h.snowShare)} cy={yy} r="7" fill="#2f7db8" />
          <text x="740" y={yy + 5} text-anchor="end" class="row-val" fill={h.gap >= 0 ? '#1f5a8a' : '#a35a2f'}>{signed(h.gap)}</text>
        </g>
      {/each}
      <line x1="40" x2="740" y1="352" y2="352" class="dash" />
    </g>

    <!-- SCATTER (dots travel from map centroids) -->
    <g class="layer on dots" aria-hidden={!isScatter}>
      <g class="fade" class:shown={isScatter}>
        <text x="80" y="70" class="chart-title">Snow tows per street-km vs {xAttr[xKey].replace(' (%)', '')}</text>
        {#each yTicks as t}<line x1="80" x2="560" y1={scatter.y(t)} y2={scatter.y(t)} class="grid" /><text x="72" y={scatter.y(t) + 4} text-anchor="end" class="axis-label">{t}</text>{/each}
        {#each scatter.xTicks as t}<text x={scatter.x(t)} y="490" text-anchor="middle" class="axis-label">{t}%</text>{/each}
        <text x="320" y="514" text-anchor="middle" class="axis-label strong">{xAttr[xKey]}</text>
        <text x="80" y="88" class="note">y: square-root scale · size = residents · color = {colorBy === 'type' ? 'neighborhood type' : 'storm share gap'}</text>
      </g>
      {#each areas as a (a.name)}
        {@const p = scatterByName.get(a.name)}
        {#if p}
          <circle class="dot" r={p.r} fill={dotColor(p.row)}
            stroke={selected === a.name ? '#cc5a61' : '#ffffff'} stroke-width={selected === a.name ? 3 : 1}
            style={`transform:translate(${isScatter ? p.x : a.cx}px, ${isScatter ? p.y : a.cy}px);opacity:${isScatter ? 0.88 : 0};pointer-events:${isScatter ? 'auto' : 'none'}`}
            role="button" tabindex={isScatter ? 0 : -1} aria-label={readoutFor(a.name)}
            onmouseenter={() => hover = readoutFor(a.name)} onfocus={() => hover = readoutFor(a.name)}
            onclick={() => pick(a.name)} onkeydown={(e) => keyPick(e, a.name)} />
        {/if}
      {/each}
      <g class="fade" class:shown={view === 'scatter-notes' || (isScatter && selected)}>
        {#each scatter.points.filter((p: any) => (view === 'scatter-notes' && noteNames.includes(p.name)) || p.name === selected) as p (p.name)}
          <text x={p.x > 470 ? p.x - p.r - 4 : p.x + p.r + 4} y={p.y + 4} text-anchor={p.x > 470 ? 'end' : 'start'} class="dot-label">{p.name.replace("Steven's Square - Loring Heights", 'Steven’s Square')}</text>
        {/each}
      </g>
      <g class="fade" class:shown={isScatter}>
        <text x="590" y="110" class="axis-label strong">ρ with tows per street-km</text>
        <text x="590" y="128" class="note">dot = ρ, bar = 95% interval</text>
        {#each story.associations as a, i (a.key)}
          {@const ax = linear(-0.4, 0.8, 590, 740)}
          <text x="590" y={160 + i * 44} class="note">{a.label.replace('Households without a vehicle', 'No vehicle').replace('People below poverty', 'Poverty').replace('Renter households', 'Renters').replace('Residents aged ', 'Age ').replace('Population density', 'Density')}</text>
          <line x1={ax(a.low)} x2={ax(a.high)} y1={172 + i * 44} y2={172 + i * 44} stroke={a.key === 'street_km' ? '#c9d3dd' : '#2f7db8'} stroke-width="5" stroke-linecap="round" />
          <circle cx={ax(a.rho)} cy={172 + i * 44} r="5" fill={a.key === 'street_km' ? '#8a9bad' : '#0b1d32'} />
          <text x="740" y={164 + i * 44} text-anchor="end" class="list-val">{rho(a.rho)}</text>
        {/each}
        <line x1={linear(-0.4, 0.8, 590, 740)(0)} x2={linear(-0.4, 0.8, 590, 740)(0)} y1="140" y2="420" class="dash" />
        {#if colorBy === 'type'}
          {#each TYPE_ORDER as t, i}<circle cx="596" cy={436 + i * 18} r="6" fill={typeColor[t]} /><text x="608" y={440 + i * 18} class="note">{t.replace(' / family', '')}</text>{/each}
        {:else}
          <circle cx="596" cy="452" r="6" fill={GAP_COLORS.gain} /><text x="608" y="456" class="note">gains ≥ 2 pp in storms</text>
          <circle cx="596" cy="474" r="6" fill={GAP_COLORS.loss} /><text x="608" y="478" class="note">loses ≥ 2 pp</text>
          <circle cx="596" cy="496" r="6" fill={GAP_COLORS.flat} /><text x="608" y="500" class="note">within 2 pp</text>
        {/if}
      </g>
    </g>

    <!-- POVERTY GROUPS -->
    <g class="layer" class:on={isGroups} aria-hidden={!isGroups}>
      <text x="70" y="70" class="chart-title">Five poverty groups (about 17 neighborhoods each)</text>
      {#each [0, 10, 20, 30, 40] as t}<line x1="70" x2="560" y1={gy(t)} y2={gy(t)} class="grid" /><text x="62" y={gy(t) + 4} text-anchor="end" class="axis-label">{t}%</text>{/each}
      {#each story.povertyGroups as g, i (g.group)}
        {@const gx = 84 + i * 96}
        {#each [['streetShare', '#c9d3dd'], ['snowShare', '#2f7db8'], ['ordinaryShare', '#8a9bad']] as [key, color], j}
          <rect class="grow-y" class:shown={isGroups} style={`transition-delay:${isGroups ? (i * 3 + j) * 40 : 0}ms`}
            x={gx + j * 24} y={gy(g[key])} width="22" height={450 - gy(g[key])} fill={color} />
        {/each}
        <text x={gx + 35} y={gy(g.snowShare) - 6} text-anchor="middle" class="list-val">{fmt0.format(g.snowShare)}%</text>
        <text x={gx + 35} y="470" text-anchor="middle" class="axis-label strong">{groupNames[i]}</text>
        <text x={gx + 35} y="487" text-anchor="middle" class="note">{fmt0.format(g.povertyMin)}–{fmt0.format(g.povertyMax)}% poor</text>
      {/each}
      <g>
        <rect x="590" y="100" width="12" height="12" fill="#c9d3dd" /><text x="608" y="111" class="note">share of streets</text>
        <rect x="590" y="122" width="12" height="12" fill="#2f7db8" /><text x="608" y="133" class="note">share of snow tows</text>
        <rect x="590" y="144" width="12" height="12" fill="#8a9bad" /><text x="608" y="155" class="note">share of police-stop tows</text>
        <text x="590" y="196" class="axis-label strong">Snow tows per street-km</text>
        {#each story.povertyGroups as g, i (g.group)}
          <text x="590" y={222 + i * 24} class="list-name">{groupNames[i]}</text>
          <text x="740" y={222 + i * 24} text-anchor="end" class="list-val">{fmt.format(g.perStreetKm)}</text>
        {/each}
        <text x="590" y="370" class="note">Peak: the fourth group</text>
        <text x="590" y="386" class="note">(14–23% poverty), dense</text>
        <text x="590" y="402" class="note">renter corridors.</text>
      </g>
    </g>
  </svg>
  </div>
  {#if compact}<MobileStoryDetails {onevent} {story} view={requestedView} {selected} {onselect} {xKey} {colorBy} />{/if}
  {#if isMap}<p class="map-scale-note">{metric === 'snow' || metric === 'ordinary' ? `Both share maps use the same 0–${scales.share}% range and colors. Snow: 5,355 mapped records from nine events. Comparison: 1,332 winter police-stop tows, not all ordinary towing.` : metric === 'gap' ? 'Difference in percentage points: snow share minus police-stop tow share. Blue is positive, orange is negative; zero is neutral.' : 'Street intensity uses public street centerline length, not parkable curb length.'} Pale gray means unavailable data.</p>{/if}
  <figcaption class="readout" aria-live="polite">{hover || 'Hover, tap or tab to any mark for its exact values.'}</figcaption>
</figure>

<style>
  .map-scale-note { font-size: 13px; line-height: 1.5; color: #38566d; margin: 8px 0; }
  .story-graphic { margin: 0; background: #ffffff; border: 1px solid #d5e2ec; border-radius: 10px; padding: 10px 12px 12px; }
  .replay-reset .layer, .replay-reset .fade, .replay-reset .grow-x, .replay-reset .grow-y, .replay-reset .grow-x-left, .replay-reset .column, .replay-reset .area, .replay-reset .dot { transition:none!important; }
  .chart-viewport { min-width:0; }
  .chart-viewport:focus-visible { outline:3px solid #a8343e;outline-offset:2px; }
  .chart-pan-hint { font-size:14px;line-height:1.5;color:#38566d; }
  svg { width: 100%; height: auto; display: block; overflow: hidden; }
  @media(max-width:900px) {
    .wide-chart { overflow-x:auto;overscroll-behavior-x:contain; }
    .wide-chart svg { width:760px;max-width:none; }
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
  .cell { cursor: pointer; outline: none; }
  .cell:hover, .cell:focus-visible { stroke: #cc5a61; stroke-width: 2; }
  .pie { cursor: pointer; outline: none; }
  .pie:hover path, .pie:focus-visible path { stroke: #0b1d32; }
  .column { transform-box: view-box; transform-origin: 0 430px; transform: scaleY(0); transition: transform 650ms cubic-bezier(.2,.7,.2,1); cursor: pointer; outline: none; }
  .column.grown { transform: scaleY(1); }
  .column:hover rect:not(.hit), .column:focus-visible rect:not(.hit) { filter: brightness(1.15); }
  .area { transition: fill 600ms ease; cursor: pointer; outline: none; }
  .area:hover, .area:focus-visible { stroke: #0b1d32; stroke-width: 2; }
  .dot { transition: transform 900ms cubic-bezier(.3,.7,.2,1), opacity 500ms ease; cursor: pointer; outline: none; }
  .dot:hover, .dot:focus-visible { stroke: #0b1d32; stroke-width: 2.5; }
  .row { cursor: pointer; outline: none; }
  .row:hover rect, .row:focus-visible rect, .row.sel rect { fill: #eef5fb; }
  .grid { stroke: #e3ebf1; stroke-width: 1; }
  .dash { stroke: #8a9bad; stroke-width: 1; stroke-dasharray: 4 4; }
  .mean { stroke: #0b1d32; stroke-width: 2; stroke-dasharray: 8 4; }
  text { font-family: 'DM Sans', sans-serif; fill: #2b3f55; font-variant-numeric: tabular-nums; }
  .chart-title { font: 700 15px 'Space Grotesk', sans-serif; fill: #0b1d32; }
  .axis-label { font-size: 12px; fill: #4a6178; }
  .axis-label.big { font: 700 18px 'Space Grotesk', sans-serif; fill: #0b1d32; }
  .axis-label.strong { font-weight: 700; fill: #0b1d32; }
  .bar-text { font-size: 13px; fill: #2b3f55; }
  .note { font-size: 11.5px; fill: #5a6f86; }
  .annot { font-size: 13px; font-weight: 700; fill: #0b1d32; }
  .annot.accent { font: 700 22px 'Space Grotesk', sans-serif; fill: #cc5a61; }
  .list-name { font-size: 13px; fill: #0b1d32; }
  .list-name.sel { font-weight: 700; fill: #a8343e; }
  .list-val { font-size: 13px; font-weight: 700; fill: #0b1d32; }
  .row-name { font-size: 13px; fill: #0b1d32; }
  .row-val { font-size: 13px; font-weight: 700; }
  .dot-label { font-size: 12px; font-weight: 700; fill: #0b1d32; paint-order: stroke; stroke: #ffffff; stroke-width: 3px; }
  .legend-bar { height: 14px; border-radius: 3px; border: 1px solid #d5e2ec; margin-top: 8px; }
  .readout { min-height: 22px; margin-top: 6px; font-size: 13px; color: #2b3f55; }
  @media (prefers-reduced-motion: reduce) {
    .layer, .fade, .grow-x, .grow-y, .grow-x-left, .column, .area, .dot { transition: none !important; }
  }
</style>
