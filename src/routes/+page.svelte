<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { afterNavigate, replaceState } from '$app/navigation';
  import { base } from '$app/paths';
  import DataStatus from '$lib/DataStatus.svelte';
  import { loadDataset, dataErrorMessage } from '$lib/dataLoader.mjs';
  import SampleGuide from '$lib/SampleGuide.svelte';
  import HistoricalExplorer from '$lib/HistoricalExplorer.svelte';
  import AnalysisChecks from '$lib/AnalysisChecks.svelte';
  import SourcesCredits from '$lib/SourcesCredits.svelte';
  import CameraDayControl from '$lib/CameraDayControl.svelte';
  import NeighborhoodMap from '$lib/NeighborhoodMap.svelte';
  import DaySmallMultiples from '$lib/DaySmallMultiples.svelte';
  import NeighborhoodMatrix from '$lib/NeighborhoodMatrix.svelte';
  import DaySignatures from '$lib/DaySignatures.svelte';
  import EventComparison from '$lib/EventComparison.svelte';
  import EventFingerprints from '$lib/EventFingerprints.svelte';
  import EventConstellation from '$lib/EventConstellation.svelte';
  import { brushByDayTwo, brushStatus } from '$lib/constellationBrush.mjs';
  import { applyView, readView, viewLink } from '../../demo/src/lib/viewLink.mjs';
  import { constellationRows } from '$lib/eventConstellation.mjs';
  import RankSensitivity from '$lib/RankSensitivity.svelte';
  import NeighborhoodContext from '$lib/NeighborhoodContext.svelte';
  import ScrollStory from '$lib/story/ScrollStory.svelte';
  import { stormLayout, mean } from '$lib/story/storyModel.mjs';
  import FindingsExplorer from '$lib/story/FindingsExplorer.svelte';
  import { contextRows, contextDomain, type ContextMeasure, type ContextAttribute, type NeighborhoodContextData } from '$lib/neighborhoodContext.mjs';
  import { countInScope, eventDays, shares, type NeighborhoodGeoJSON } from '$lib/analytics';
  import {
    type DayRow, type EventRow, type Summary
  } from '$lib/preliminary';

  let summary: Summary | null = null;
  let geography: NeighborhoodGeoJSON | null = null;
  let selectedDay = 0;
  let storyDay = 0; // section 05 scroll focus only; never written into the shared filter
  let selectedEvent = 'all';
  let selectedNeighborhood = 'all';
  let storyMode = false;
  let fitScope = false;
  let brushMin = 0;
  let brushMax = 100;
  let loadError = '';
  let neighborhoodContext: NeighborhoodContextData | null = null;
  let contextMeasure: ContextMeasure = 'street';
  let story: any = null;
  let history:any=null;
  let historicalEvent='';
  let historicalPanel:any=null;
  async function openHistorical(id:string){historicalPanel?.pause();historicalEvent=id;await tick();document.getElementById('history-explorer')?.scrollIntoView({block:'start',behavior:'instant'});}

  let loading = true;
  let request: AbortController | null = null;
  let generation = 0;
  let contextAttribute: ContextAttribute = 'renters';

  const measureLabels = { count: 'Observed tow records', residents: 'Records per 1,000 residents', area: 'Records per km²', street: 'Records per street-km' };

  const rules = [
    { day: 1, hours: '9 PM', title: 'Snow Emergency Routes', detail: 'No parking on either side of Snow Emergency routes (until fully plowed).' },
    { day: 2, hours: '8 AM', title: 'Even sides + parkways', detail: 'No parking on even sides of non-emergency-route streets or either side of parkways (until fully plowed).' },
    { day: 3, hours: '8 AM', title: 'Odd sides', detail: 'No parking on odd sides of non-emergency-route streets (until fully plowed).' }
  ];
  const fmt = new Intl.NumberFormat('en-US');

  async function reload() {
    const attempt = ++generation;
    request?.abort(); request = new AbortController();
    loading = true; loadError = '';
    summary = null; geography = null; story = null; neighborhoodContext = null; history=null;
    try {
      const result = await loadDataset(base, {signal: request.signal});
      if (attempt !== generation) return;
      summary = result.data['summary.json']; geography = result.data['neighborhoods.geojson'];
      story = result.data['story.json']; neighborhoodContext = result.data['neighborhood-context.json'];
      history=result.data['history.json'];historicalEvent=history.events[0].id;
      restoreFilters();
    } catch (error) { if (attempt === generation) loadError = dataErrorMessage(error); }
    finally { if (attempt === generation) loading = false; }
    if (attempt === generation && !loadError) await locateSection();
  }

  function restoreFilters() {
    if (!summary || !geography) return;
    const view = readView(location.search, summary.events.map(e => e.id), geography.features.map(f => f.properties.name));
    selectedEvent = view.event;
    selectedDay = view.day;
    selectedNeighborhood = view.neighborhood;
    brushMin = view.brushMin;
    brushMax = view.brushMax;
    contextMeasure = view.measure as ContextMeasure;
    contextAttribute = view.attribute as ContextAttribute;
    fitScope = 'fit' in view && view.fit === '1';
  }

  const deepSections = new Set(['constellation','geography','comparison','methods']);
  let pendingJump = 0;
  async function locateSection() {
    const requestId = ++pendingJump;
    const id = location.hash.slice(1);
    if (!id || !summary) return;
    if (deepSections.has(id)) storyMode = true;
    await tick();
    await document.fonts.ready;
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (requestId !== pendingJump || location.hash.slice(1) !== id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const heading = target.querySelector<HTMLElement>('h1,h2') ?? target.nextElementSibling?.querySelector<HTMLElement>('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
    target.scrollIntoView({block:'start',behavior:'instant'});
  }

  function navigateSection() {
    if (loading || !summary) return;
    restoreFilters();
    void locateSection();
  }
  afterNavigate(navigateSection);
  onMount(() => {
    void reload();
    window.addEventListener('hashchange', navigateSection);
    window.addEventListener('popstate', navigateSection);
    return () => {
      pendingJump++;
      generation++;
      request?.abort();
      window.removeEventListener('hashchange', navigateSection);
      window.removeEventListener('popstate', navigateSection);
    };
  });
  function selectFromStory(name: string) { selectedNeighborhood = name; }

  $: mapPreview = `Open ${selectedEvent === 'all' ? 'Bridge' : selectedEvent} · Day ${selectedDay || 2} · ${selectedNeighborhood === 'all' ? 'Marcy Holmes' : selectedNeighborhood} in 3D`;
  $: viewState = {
    event: selectedEvent, day: selectedDay, neighborhood: selectedNeighborhood,
    brushMin, brushMax, measure: contextMeasure, attribute: contextAttribute,
    fit: fitScope ? '1' : undefined
  };
  $: mapLink = viewLink('3d', viewState);
  $: if (!loading && summary && geography) {
    const nextUrl = applyView(new URL(location.href), viewState);
    if (nextUrl.href !== location.href) replaceState(nextUrl, {});
  }
  $: events = (summary?.events ?? []) as EventRow[];
  $: overallDays = (summary?.days ?? []) as DayRow[];
  $: chartDays = eventDays(summary, selectedEvent, overallDays);
  $: chartTotal = chartDays.reduce((total, row) => total + row.count, 0);
  $: scopeDay = selectedDay ? 'Day ' + selectedDay : 'All days';
  $: cityInScope = selectedDay ? chartDays.find(row => row.day === selectedDay)?.count ?? 0 : chartTotal;
  $: maxDayCount = Math.max(1, ...chartDays.map((row) => row.count));
  $: selectedArea = geography?.features.find((feature) => feature.properties.name === selectedNeighborhood)?.properties;
  $: selectedAreaCount = selectedArea ? countInScope(selectedArea, selectedEvent, selectedDay) : 0;
  $: titleScope = selectedEvent === 'all' ? 'all nine events' : selectedEvent;
  $: peakRow = chartDays.reduce((best,row)=>row.count>best.count?row:best,chartDays[0]);
  $: peakShare = (peakRow?.count??0)/Math.max(1,chartTotal)*100;
  $: cityDays = summary?.days ?? [];
  $: heroStorms = story ? heroChart(story) : null;
  /** Hero chart: storm columns by rule day, plus each era's average and the storms missing from the 2020–22 gap. */
  function heroChart(story: any) {
    const geo = stormLayout(story.storms, { x0: 0, x1: 460, top: 56, base: 250 });
    const [early, late] = [false, true].map((isLate) => geo.columns.filter((c: any) => c.late === isLate));
    const eras = [early, late].map((cols: any[], i) => ({
      label: ['2015–20', '2022–25'][i], x0: cols[0].x, x1: cols.at(-1).x + cols.at(-1).width,
      top: Math.min(...cols.map((c) => c.top)), avg: mean(cols.map((c) => c.tows))
    }));
    return { ...geo, eras, drop: Math.round((1 - eras[1].avg / eras[0].avg) * 100),
      excluded: story.quarantined.filter((q: any) => q.start > early.at(-1).start && q.start < late[0].start).length };
  }
  $: overviewEvents = geography ? constellationRows(events, geography) : [];
  $: brushedEvents = brushByDayTwo(overviewEvents, brushMin, brushMax);
  $: brushedEventIds = new Set(brushedEvents.map(event => event.id));
  $: brushActive = brushMin>0 || brushMax<100;
  $: contextMapValues = geography && neighborhoodContext
    ? Object.fromEntries(contextRows(geography, neighborhoodContext, selectedEvent, selectedDay, contextMeasure).map(row => [row.name, row.value])) : null;
  $: contextMapDomain = geography && neighborhoodContext ? contextDomain(geography, neighborhoodContext, contextMeasure) : null;

  function observeDayStep(node: HTMLElement, day: number) {
    if (typeof IntersectionObserver === 'undefined') return {};
    // The step under the viewport's center line is the one being read (same rule as ScrollStory).
    const observer = new IntersectionObserver((entries) => {
      // ≤1040px (story.css): maps are no longer pinned beside the steps, and 761–1040px puts the steps side by side.
      if (matchMedia('(max-width: 1040px)').matches) return;
      if (entries.some((entry) => entry.isIntersecting)) storyDay = day;
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
    observer.observe(node);
    return { destroy() { observer.disconnect(); } };
  }

  function selectMatrixCell(detail: { neighborhood: string; event: string }) {
    selectedNeighborhood = detail.neighborhood;
    selectedEvent = detail.event;
  }


  // A day picked anywhere replaces section 05's scroll focus.
  $: clearStoryDay(selectedDay);
  function clearStoryDay(_day: number) { storyDay = 0; }

  function resetFilters() {
    selectedDay = 0;
    storyDay = 0;
    selectedEvent = 'all';
    selectedNeighborhood = 'all';
    brushMin = 0; brushMax = 100;
    contextMeasure = 'street';
    contextAttribute = 'renters';
    fitScope = false;
  }
  function showFullStory() { storyMode = true; }
</script>

<svelte:head>
  <title>Same Rule, Different Streets: Minneapolis Snow Emergency Tows</title>
  <meta name="description" content="A scroll story on where Minneapolis Snow Emergency tows land, how that differs from where police-stop tows land, and which neighborhood traits go with the pattern." />
</svelte:head>

<div class="shell" class:focus-view={!storyMode}>
  <a class="skip-link" href="#home">Skip to main content</a>
  <header class="topbar">
    <a href="#home" class="brand"><span class="brand-flake" aria-hidden="true">❄︎</span> MINNEAPOLIS <span>/ DATA STORIES</span></a>
    <nav aria-label="Main navigation">
      <a href="#story">Story</a>
      <a class="explore-3d" href={mapLink} title={mapPreview} target="_blank" rel="noopener noreferrer" aria-label="Explore in 3D (opens in a new tab)">Explore in 3D <span aria-hidden="true">↗</span></a>
      <a href="#sources-credits">Sources &amp; Credits</a>
      <a href={`${base}/fp2/`}>FP2 · Neighborhoods</a>
      <a href="#history-explorer">Historical maps</a>
      <a href="#focus-dashboard">Dashboard</a>
      <a href="#findings-explorer">Findings</a>
      <a href="#constellation" onclick={showFullStory}>Brush &amp; link</a>
      <a href="#geography" onclick={showFullStory}>Day maps</a>
      <a href="#comparison" onclick={showFullStory}>Compare</a>
      <a href="#methods" onclick={showFullStory}>Methods</a>
    </nav>
  </header>

  <main id="home">
    <section class="hero">
      <p class="eyebrow">AN INTERACTIVE CIVIC DATA STORY <span class="dot">●</span> MINNEAPOLIS, MN</p>
      <h1>THREE DAYS.<br />THREE RULES.<br /><em>ONE CITY.</em></h1>
      <p class="lead">Snow Emergency restrictions change by rule day and street type. <strong>Where do recorded snow-emergency tows concentrate, and how does their geography compare with winter police-stop tows?</strong></p>
      <div class="hero-meta">
        <div><strong>{story ? fmt.format(story.totals.stormTows) : '—'}</strong><span>storm tows, 2015–2025</span></div>
        <div><strong>{story?.storms.length ?? '—'}</strong><span>selected three-day events</span></div>
        <div><strong>{geography?.features.length ?? '—'}</strong><span>neighborhoods compared</span></div>
      </div>
      <a class="scroll-link" href="#story">Start the story ↓</a>
      {#if heroStorms}
        <figure class="hero-storms">
          <p class="hero-key">{#each ['routes', 'even side', 'odd side'] as rule, i}<span><i style:background={`var(--day-${i + 1})`}></i>Day {i + 1} · {rule}</span>{/each}</p>
          <svg viewBox="0 0 460 272" role="img" aria-label={`Tows per storm by rule day, ${heroStorms.columns.length} clean storms in date order. The average per storm fell from ${fmt.format(Math.round(heroStorms.eras[0].avg))} in 2015–20 to ${fmt.format(Math.round(heroStorms.eras[1].avg))} in 2022–25, down ${heroStorms.drop}%.`}>
            {#each heroStorms.columns as c (c.id)}{#each c.segments as seg}<rect x={c.x} y={seg.y} width={c.width} height={Math.max(0, seg.h - 1)} fill={`var(--day-${seg.day})`} />{/each}{/each}
            {#each heroStorms.eras as era, i}
              <path d={`M${era.x0} ${era.top - 7}v-5H${era.x1}v5`} class="era-bracket" />
              <text x={era.x0} y={era.top - 22} class="era-avg">{fmt.format(Math.round(era.avg))}<tspan class="era-unit" dx="6">avg per storm</tspan></text>
              <text x={era.x0} y={era.top - 44} class="era-label">{era.label}</text>
              {#if i === 1}<text x={era.x0} y={era.top - 62} class="era-drop">−{heroStorms.drop}%</text>{/if}
            {/each}
            <line x1="0" x2="460" y1="250.5" y2="250.5" class="hero-floor" />
            {#if heroStorms.gapX}
              <line x1={heroStorms.gapX} x2={heroStorms.gapX} y1="206" y2="256" class="hero-gap" />
              <text x={heroStorms.gapX} y="268" text-anchor="middle" class="era-label">2020–22 · {heroStorms.excluded} storms excluded</text>
            {/if}
            <text x="0" y="268" class="era-label">2015/16</text>
            <text x="460" y="268" text-anchor="end" class="era-label">2025/26</text>
          </svg>
          <figcaption>Tows per storm by rule day, {heroStorms.columns.length} clean storms in date order. Storms with incomplete records are left out.</figcaption>
        </figure>
      {/if}
    </section>

    <div class:verified={summary !== null} class="status-strip">
      <span class="status-dot"></span>
      {#if summary}
        Regenerated City ArcGIS data · {new Date(summary.generated_at_utc).toLocaleDateString('en-US')} · {fmt.format(summary.unassigned_neighborhood_count ?? 0)} unassigned map points
      {:else}
        {loading ? 'Verifying project data…' : 'Data unavailable — use Retry data below'}
      {/if}
      {#if loadError}<span class="error-text"> · {loadError}</span>{/if}
    </div>

    <DataStatus {loading} error={loadError} retry={reload} />
    <div class="data-content" hidden={!summary}>
    <div id="sample-guide">{#if story && summary}<SampleGuide {story} {summary} />{/if}</div>

    <div id="story" class="anchor-target">
    {#if story && geography}
      <ScrollStory {story} {geography} onevent={openHistorical} selected={selectedNeighborhood === 'all' ? null : selectedNeighborhood} onselect={selectFromStory} />

    {:else}
      <p class="focus-evidence-note" role="status">Loading the story…</p>
    {/if}
    </div>


    <div id="history-explorer" class="anchor-target">
      {#if history && geography}<HistoricalExplorer {history} {geography} bind:this={historicalPanel} bind:eventId={historicalEvent} selected={selectedNeighborhood==='all'?'':selectedNeighborhood} onselect={name=>selectFromStory(name||'all')} />{/if}
    </div>
    <section class="focus-dashboard" id="focus-dashboard" aria-labelledby="focus-title">
      <div class="focus-heading">
        <div><p class="eyebrow">Scene 5 · Explore</p>
        <h2 id="focus-title">Find the pattern. <em>See it move.</em></h2>
        <p>Choose a day, brush Day 2 shares, or select a neighborhood. The linked views respond together.</p></div>
        <button class="focus-mode-switch" onclick={() => storyMode = !storyMode} aria-expanded={storyMode}>
          {storyMode ? 'Hide deep dive ↑' : 'Explore all charts ↗'}
        </button>
      </div>
      <p class="focus-evidence-note">This dashboard switches to the fixed nine-event sample (2022–2025): 5,423 citywide records, 5,355 mapped and 68 unmatched. It is not the full 29-event timeline. <a href="#sample-guide">Sample details</a></p>
      <div class="focus-toolbar" aria-label="Linked visualization controls">
        <label>SNOW EMERGENCY <select bind:value={selectedEvent} disabled={!summary} aria-label="Dashboard Snow Emergency">
          <option value="all">All 9 events</option>
          {#each events as event}<option value={event.id}>{event.id}</option>{/each}
        </select></label>
        <fieldset class="focus-day-picker"><legend>RULE DAY</legend>
          {#each [0,1,2,3] as day}<button type="button" class:active={selectedDay===day}
            aria-pressed={selectedDay===day} onclick={()=>selectedDay=day}>{day===0?'All':'Day '+day}</button>{/each}
        </fieldset>
        <label>MAP &amp; PLOT<select bind:value={contextMeasure} aria-label="Map and plot measure" disabled={!neighborhoodContext}><option value="street">Per street-km</option><option value="count">Count</option><option value="residents">Per 1,000 residents</option><option value="area">Per km²</option></select></label>
        <button class="focus-reset" onclick={resetFilters} type="button">Reset all ↺</button>
      </div>
      <CameraDayControl {selectedDay} onselect={(day) => selectedDay = day} />
      <div class="focus-stats" aria-live="polite">
        <div><span>Citywide · all days</span><strong>{fmt.format(chartTotal)}</strong><small>{titleScope} · three-day total</small></div>
        <div><span>Citywide peak day</span><strong>Day {peakRow?.day??'—'}</strong><small>{titleScope} · {peakShare.toFixed(1)}% of all three days</small></div>
        <div><span>Citywide · {scopeDay}</span><strong>{fmt.format(cityInScope)}</strong><small>{titleScope} · including unmatched records</small></div>
        <div><span>Neighborhood · {scopeDay}</span><strong>{selectedArea?fmt.format(selectedAreaCount):'—'}</strong><small>{selectedArea ? selectedArea.name + ' · ' + titleScope : 'Choose an area'}</small></div>
      </div>
      <div class="focus-content">
        <div class="focus-analysis">
          <div class="focus-panel-title"><h3>When are tows recorded?</h3><span>Citywide composition, not risk</span></div>
          <div class="focus-day-bars">
            {#each chartDays as row}<button type="button" class:active={selectedDay===row.day} aria-pressed={selectedDay===row.day}
                aria-label={'DAY 0'+row.day+' '+(row.count/Math.max(1,chartTotal)*100).toFixed(1)+'%. Focus Day '+row.day}
                onclick={()=>selectedDay=selectedDay===row.day?0:row.day}>
                <span class="focus-bar-name">DAY 0{row.day}</span>
                <span class="focus-bar-track"><i class={'day-'+row.day} style:width={(row.count/maxDayCount*100)+'%'}></i></span>
                <strong>{(row.count/Math.max(1,chartTotal)*100).toFixed(1)}%</strong></button>
            {/each}
          </div>
          <div class="focus-brush">
            <div class="focus-panel-title"><h3>Brush events by Day 2 share</h3><span aria-live="polite">{brushMin}%–{brushMax}% · {brushedEvents.length} matching {brushedEvents.length===1?'event':'events'}</span></div>
            <p class="brush-hint">The range highlights matches. Choose any event to update the map.</p>
            <div class="focus-brush-ranges">
              <label>FROM {brushMin}%<input type="range" min="0" max={brushMax} step="5" bind:value={brushMin} aria-label="Dashboard minimum Day 2 share" disabled={!summary}/></label>
              <label>TO {brushMax}%<input type="range" min={brushMin} max="100" step="5" bind:value={brushMax} aria-label="Dashboard maximum Day 2 share" disabled={!summary}/></label>
            </div>
            <div class="focus-event-list" aria-label="Linked events">
              {#each overviewEvents as event}
                <button type="button" class:muted={brushActive&&!brushedEventIds.has(event.id)}
                  class:selected={selectedEvent===event.id} aria-pressed={selectedEvent===event.id}
                  title={event.id+' · '+(event.day2Share*100).toFixed(1)+'% Day 2 of citywide records'}
                  onclick={()=>selectedEvent=selectedEvent===event.id?'all':event.id}>
                  <span>{event.id}</span><strong>{(event.day2Share*100).toFixed(1)}%</strong>
                  <i style:width={(event.day2Share*100)+'%'}></i></button>
              {/each}
            </div>
            {#if !geography}<p class="mini-note">Waiting for validated City map data.</p>{/if}
            {#if brushActive}<button class="focus-clear-brush" onclick={()=>{brushMin=0;brushMax=100;}}>Clear brush ↺</button>{/if}
          </div>
        </div>
        <div class="focus-map">
          <div class="focus-panel-title"><h3>Where does it happen?</h3><span>{selectedDay?'Day '+selectedDay:'All days'} · {titleScope}</span></div>
          {#if brushActive}<p class="brush-status" role="status">{brushStatus(overviewEvents, selectedEvent, brushMin, brushMax)}</p>{/if}
          {#if geography && summary}
            <NeighborhoodMap {geography} {selectedDay} {selectedEvent} {selectedNeighborhood}
              metricValues={contextMapValues} maxDomain={contextMapDomain}
              metricLabel={contextMeasure === 'count' ? 'observed tows' : measureLabels[contextMeasure].toLowerCase()}
              on:select={event=>selectedNeighborhood=event.detail}/>
            <div class="focus-map-footer" aria-live="polite"><strong>{selectedArea?.name??'Choose a neighborhood'}</strong>
              <span>{selectedArea?fmt.format(selectedAreaCount)+(selectedAreaCount === 1 ? ' mapped tow in scope' : ' mapped tows in scope'):`Color shows ${measureLabels[contextMeasure].toLowerCase()}.`}</span>
              {#if selectedArea}<button onclick={()=>selectedNeighborhood='all'}>Clear area ×</button>{/if}
              <a href={mapLink} title={mapPreview} target="_blank" rel="noopener noreferrer" aria-label="View in 3D (opens in a new tab)">View in 3D ↗</a>
            </div>
          {:else}<p class="focus-data-loading" role="status">Map awaits verified neighborhood data. No synthetic geography.</p>{/if}
        </div>
      </div>
      {#if geography && summary && neighborhoodContext}
        <NeighborhoodContext {geography} context={neighborhoodContext} {selectedEvent} {selectedDay} {selectedNeighborhood}
          measure={contextMeasure} measureLabel={measureLabels[contextMeasure]} bind:attribute={contextAttribute} bind:fitScope on:select={event=>selectedNeighborhood=event.detail}/>

      {:else}<p class="focus-evidence-note" role="status">{neighborhoodContext ? 'Context needs verified neighborhood tow data.' : 'Loading neighborhood context…'}</p>{/if}
      <p class="focus-evidence-note">9 historical emergencies · City of Minneapolis tow records · unmatched locations excluded from mapped counts. No towing-risk or causal claims.</p>
    </section>

    <div id="findings-explorer" class="anchor-target">
    {#if story && geography}
      <FindingsExplorer {story} {geography} onevent={openHistorical} selected={selectedNeighborhood === 'all' ? null : selectedNeighborhood} onselect={selectFromStory} />
    {/if}
    </div>

    <section class="section rules-section" id="rules">
      <div class="section-heading"><h2>Same storm.<br />Different streets.</h2><p>Each emergency day has a distinct restriction. Those differences are central to this analysis.</p></div>
      <div class="rule-cards">
        {#each rules as rule}
          <article class="rule-card">
            <span class="rule-time">DAY {rule.day} · FROM {rule.hours}</span>
            <h3>{rule.title}</h3>
            <p>{rule.detail}</p>
            <button class:active={selectedDay === rule.day} onclick={() => selectedDay = selectedDay === rule.day ? 0 : rule.day}>
              {selectedDay === rule.day ? 'Selected ✓' : 'Highlight Day ' + rule.day + ' ↗'}
            </button>
          </article>
        {/each}
      </div>
      <p class="mini-note">Simplified rule summaries. Streets may reopen after they are fully plowed. <a href="https://www.minneapolismn.gov/getting-around/snow/snow-emergencies/snow-parking-rules/" target="_blank" rel="noreferrer">Read the current official City parking rules ↗</a></p>
    </section>

    <section class="section findings-section" id="findings">
      <div class="section-heading"><h2>Day 2 leads.<br /><em>But not everywhere.</em></h2><p>Observed records by emergency day, {titleScope}. Select an event when regenerated data is available.</p></div>
      <div class="panel stats-panel">
        <div class="panel-header">
          <h3>Day-by-day composition</h3><span>{fmt.format(chartTotal)} observed records</span>
        </div>
        <div class="bar-list">
          {#each chartDays as row}
            <button class:chosen={selectedDay === row.day} class="bar-row" onclick={() => selectedDay = selectedDay === row.day ? 0 : row.day}>
              <strong>DAY 0{row.day}</strong>
              <div class="bar-rail"><div class={'bar-fill day-' + row.day} style:width={(row.count / maxDayCount * 100) + '%'}></div></div>
              <div class="bar-data"><b>{fmt.format(row.count)}</b><span>{(row.count / Math.max(1, chartTotal) * 100).toFixed(1)}%</span></div>
            </button>
          {/each}
        </div>
        <div class="analysis-annotation"><b>READ THIS CHART</b><p>{titleScope === 'all nine events' ? 'Across the selected nine emergencies' : 'Within '+titleScope}, Day {peakRow?.day ?? '—'} has the largest observed count, representing {peakShare.toFixed(1)}% of this selection. This is a <strong>composition of recorded tows</strong>, not a measure of parking or towing risk.</p></div>
        <p class="mini-note">{summary ? 'Regenerated official City records.' : 'FP1 preliminary snapshot.'} Share of selected event records: {chartDays.map((row) => 'Day ' + row.day + ' ' + (row.count / Math.max(1, chartTotal) * 100).toFixed(1) + '%').join(' · ')}. These are observed tow records, not the risk of being towed.</p>
      </div>
    </section>

    <section class="section events-section">
      <div class="section-heading"><h2>Every storm has<br /><em>its own signature.</em></h2><p>Compare event size, within-event day composition, the largest observed neighborhood count and geocoding coverage, all in one coordinated view.</p></div>
      {#if geography && summary}
        <EventFingerprints {events} {geography} {selectedEvent}
          on:select={(event) => selectedEvent=event.detail} />
      {:else}
        <div class="event-grid">
          {#each events as event}
            <div class="event-row">
              <span class="event-name">{event.id}</span><span class="event-season">{event.season}</span>
              <div class="event-track"><div style:width={(event.total / Math.max(...events.map(e=>e.total))*100)+'%'}></div></div>
              <strong>{fmt.format(event.total)}</strong>
            </div>
          {/each}
        </div>
        <p class="mini-note">Event totals from the preliminary FP1 snapshot; full fingerprints need the validated ArcGIS data.</p>
      {/if}
    </section>


    <div id="constellation" class="story-anchor" aria-hidden="true"></div>
    {#if geography && summary}
      <section class="section constellation-section" aria-labelledby="constellation-title">
        <div class="section-heading">
          <h2 id="constellation-title">How many.<br /><em>When. Where.</em></h2>
          <p>Each dot is one complete Snow Emergency. Position compares two distinct proportions, mark area expresses total observed records, and hue identifies the peak day. Explore whether a Day 2-heavy event is also geographically concentrated: the two patterns need not align.</p>
        </div>
        <div class="panel">
          <div class="panel-header"><h3>Event constellation · nine records of history</h3><span>One mark = one emergency</span></div>
          <EventConstellation {events} {geography} {selectedEvent} bind:brushMin bind:brushMax
            on:select={(event)=>selectedEvent=event.detail}/>
        </div>
      </section>
    {/if}

    <div id="geography" class="story-anchor" aria-hidden="true"></div>
    {#if geography && summary}
      <section class="section geography-section">
        <div class="section-heading">
          <h2>Same city.<br /><em>Three different maps.</em></h2>
          <p>The three neighborhood maps below share the exact same color scale. Scroll through the day-specific observations, or choose a map to highlight its day.</p>
        </div>
        <div class="story-layout">
          <div class="story-sticky">
            <div class="panel small-multiple-shell">
              <div class="panel-header"><h3>Neighborhood tow patterns</h3><span>{titleScope}</span></div>
              <DaySmallMultiples {geography} selectedDay={storyDay || selectedDay} {selectedEvent} {selectedNeighborhood}
                on:selectDay={(event) => { selectedDay = event.detail; storyDay = 0; }}
                on:selectNeighborhood={(event) => selectedNeighborhood = event.detail}
              />
            </div>
          </div>
          <div class="story-steps">
            {#each chartDays as row, i}
              <article class:step-active={(storyDay || selectedDay) === row.day} class="story-step"
                use:observeDayStep={row.day}>
                <span class="eyebrow">DAY 0{row.day} · {['EMERGENCY ROUTES', 'EVEN SIDES', 'ODD SIDES'][i]}</span>
                <h3>{fmt.format(row.count)} recorded tows</h3>
                <p>{(row.count / Math.max(1, chartTotal) * 100).toFixed(1)}% of the observed records for {titleScope} occurred on Day {row.day}. The three maps use mapped counts, so their denominators may be slightly smaller than these citywide day totals.</p>
                <button class="story-step-action" onclick={() => { selectedDay = row.day; storyDay = 0; }}>Focus Day {row.day} ↗</button>
              </article>
            {/each}
          </div>
        </div>
      </section>

    {/if}
    <div id="recurrence" class="story-anchor" aria-hidden="true"></div>
    {#if geography && summary}
      <section class="section recurrence-section">
        <div class="section-heading">
          <h2>A recurring footprint.<br /><em>But how stable?</em></h2>
          <p>Compare observed counts across emergencies. Separate measures distinguish a neighborhood simply appearing in an event from ranking among that event’s leading tow-count neighborhoods. Method thresholds are explicit and adjustable.</p>
        </div>
        <div class="panel">
          <NeighborhoodMatrix {geography} {events} {selectedDay} {selectedEvent} {selectedNeighborhood}
            on:select={(event) => selectMatrixCell(event.detail)} />
        </div>
        <div class="panel sensitivity-panel">
          <RankSensitivity {events} {geography} {selectedDay} {selectedNeighborhood}
            on:select={(event)=>selectedNeighborhood=event.detail} />
        </div>
      </section>

    {/if}
    <div id="signatures" class="story-anchor" aria-hidden="true"></div>
    {#if geography && summary}
      <section class="section signatures-section">
        <div class="section-heading">
          <h2>Not just <em>how many</em>.<br />But <em>which day</em>.</h2>
          <p>Normalized bars compare the Day 1 / Day 2 / Day 3 composition inside each neighborhood. Compare the neighborhoods featured in the FP1 proposal, or sort by total volume and day share.</p>
        </div>
        <div class="panel">
          <DaySignatures {geography} {selectedEvent} {selectedNeighborhood}
            on:select={(event) => selectedNeighborhood = event.detail} />
        </div>
      </section>

    {/if}
    <div id="comparison" class="story-anchor" aria-hidden="true"></div>
    {#if geography && summary}
      <section class="section comparison-section">
        <div class="section-heading">
          <h2>Do storms leave<br /><em>similar footprints?</em></h2>
          <p>Compare the three-day signature or the neighborhood distribution of two Snow Emergencies. Differences in total records do not automatically imply differences in composition.</p>
        </div>
        <div class="panel"><EventComparison {events} {geography} on:selectEvent={(event) => selectedEvent = event.detail}/></div>
      </section>
    {/if}

    <section class="section explore-section" id="explore">
      <div class="section-heading"><h2>Where does the<br /><em>pattern move?</em></h2><p>Neighborhood-level counts connect three-day changes with geography. Every area uses the same City boundary dataset.</p></div>
      <div class="panel explorer-panel">
        <div class="filterbar">
          <label>EMERGENCY
            <select bind:value={selectedEvent} disabled={!summary}>
              <option value="all">All nine events</option>
              {#each events as event}<option value={event.id}>{event.id}</option>{/each}
            </select>
          </label>
          <div class="day-picker"><span>DAY</span>
            {#each [0,1,2,3] as day}
              <button class:active={selectedDay === day} onclick={() => selectedDay = day}>{day === 0 ? 'All' : day}</button>
            {/each}
          </div>
          <button class="reset" onclick={resetFilters}>Reset ↺</button>
        </div>
        {#if geography && summary}
          <div class="explorer-layout">
            <NeighborhoodMap {geography} {selectedDay} {selectedEvent} {selectedNeighborhood} on:select={(event) => selectedNeighborhood = event.detail}/>
            <aside class="area-detail">
              <span class="eyebrow">SELECTED AREA</span>
              <h3>{selectedArea?.name ?? 'Choose a neighborhood'}</h3>
              {#if selectedArea}
                <strong class="detail-count">{fmt.format(selectedAreaCount)}</strong>
                <p>observed tows in {titleScope}, {selectedDay ? 'Day ' + selectedDay : 'all days'}.</p>
                <p>{fmt.format(selectedArea.total)} across all nine events; {summary.neighborhoods.find((area) => area.name === selectedArea.name)?.event_count ?? '—'} of 9 events contain records.</p>
              {:else}
                <p>Select a neighborhood on the map to inspect its overall counts and recurrence.</p>
              {/if}
            </aside>
          </div>
        {:else}
          <div class="map-placeholder">
            <div class="map-placeholder-art" aria-hidden="true">◇ ◇ ◇<br /> ◇ ◇ ◇ ◇<br />◇ ◇ ◇</div>
            <h3>Neighborhood data is being prepared</h3>
            <p>The map will appear after the ArcGIS preprocessing script produces verified neighborhood aggregates. No invented geographic data is shown.</p>
            <code>python scripts/build_data.py</code>
          </div>
        {/if}
      </div>
    </section>

    <section class="section methods-section" id="methods">
      <div class="section-heading"><p class="eyebrow">Methods &amp; caveats</p><h2>What the data<br /><em>can and can't say.</em></h2></div>
      <div class="methods-grid">
        <div><b>Source</b><p>City of Minneapolis official ArcGIS Snow Emergency tow FeatureServer layers and neighborhood boundaries.</p></div>
        <div><b>Interpretation</b><p>Counts represent observed enforcement actions; they do not measure illegal parking prevalence or individual towing probability.</p></div>
        <div><b>Location uncertainty</b><p>Some City tow-layer metadata cites an expected address geocoding error rate of approximately 8–14%. We prioritize neighborhood-level aggregation.</p></div>
        <div><b>Complete emergencies</b><p>The selected nine events include all three days. The available Victory 2 dataset is excluded because it only contains Day 1 records.</p></div>
        <div><b>Neighborhood context</b><p>Population, rental tenure and vehicle access use 2020–2024 ACS; poverty uses 2019–2023. Estimates retain 90% margins of error and City reliability labels. Area is the supplied gross polygon, not parking supply. <a href="https://data.minneapolismn.gov/pages/minneapolis-neighborhood-explorer-dashboard" target="_blank" rel="noreferrer">City ACS source</a>.</p></div>
        <div><b>Storm sample</b><p>34 historical tow layers were screened; 29 with all three rule days and valid dates are kept for the storm timeline. The nine FP1 study-sample storms are mapped to neighborhoods (5,355 of 5,423 records matched). Five layers with Day 0 rows or a missing rule day are quarantined.</p></div>
        <div><b>Police-stop tows (not a baseline)</b><p>The comparison map uses 1,262 City Police Stop Data calls ending in a tow, November–March, Nov 2016–Dec 2025; 89% began as suspicious-vehicle calls. They fall outside the day-before-Day-1 to Day-3 window of all 34 tow layers and of 3 declarations without a layer (2022-01-22, 2022-03-06, 2025-03-05). They follow police activity, not parking enforcement, so they are not an ordinary-day baseline: we compare where each kind of tow lands (shares), never how many, and claim no storm effect. A request for the City’s full tow log is drafted but not yet sent.</p></div>
        <div><b>Street-km and statistics</b><p>Street-km sums Public Works centerline for City, County, Park Board and State surface streets, with no freeways or ramps. Eligible paths are clipped at neighborhood boundaries. Shared boundary portions are divided equally. It is not parkable curb length. Associations are Spearman rank correlations across 86 neighborhoods with 4,000-sample bootstrap 95% intervals. They describe neighborhoods, not causes or individual risk.</p></div>
      </div>
    </section>
    </div>
    {#if story}<AnalysisChecks {story} />{/if}
    <SourcesCredits {summary} />
  </main>

  <footer><span>THREE DAYS, THREE RULES</span><span>CSCI 5609 · University of Minnesota</span><a href="https://github.com/QinyangTan/minneapolis-snow-emergency-tows">Project repository ↗</a></footer>
</div>
