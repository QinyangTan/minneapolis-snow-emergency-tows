<script module lang="ts">
  // One color scale for map fills and every legend that describes them (sqrt of value / domain).
  export function mapColor(share: number): string {
    const t = Math.sqrt(Math.min(1, Math.max(0, share)));
    return 'rgb(' + [224 - 200*t, 237 - 157*t, 245 - 133*t].map(Math.round).join(',') + ')';
  }
  // Value-linear legend: stops follow the sqrt fill instead of a straight two-color blend.
  export const MAP_GRADIENT = `linear-gradient(90deg, ${[0, .1, .25, .5, .75, 1].map((p) => `${mapColor(p)} ${p * 100}%`).join(', ')})`;
</script>

<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { geoMercator, geoPath } from 'd3-geo';
  import { countInScope, type NeighborhoodGeoJSON } from './analytics';
  import { arrowNav } from './roving.mjs';

  export let geography: NeighborhoodGeoJSON;
  export let selectedDay = 0;
  export let selectedEvent = 'all';
  export let selectedNeighborhood = 'all';
  export let maxDomain: number | null = null;
  export let compact = false;
  export let metricValues: Record<string, number | null> | null = null;
  export let metricLabel = 'observed tows';

  const dispatch = createEventDispatcher<{ select: string }>();
  // The city is taller than wide: small multiples get a portrait canvas so the map fills its card.
  $: W = compact ? 360 : 760;
  const H = 520;

  $: features = geography?.features ?? [];
  // One tab stop per map (the selection, else the first shape); arrow keys move between shapes.
  $: tabStop = features.some((f) => f.properties.name === selectedNeighborhood) ? selectedNeighborhood : features[0]?.properties.name;
  $: projection = compact
    ? geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], geography as any)
    : geoMercator().fitSize([W - 30, H - 30], geography as any);
  $: path = geoPath(projection);
  $: counts = features.map((feature) => metricValues === null
    ? countInScope(feature.properties, selectedEvent, selectedDay)
    : metricValues[feature.properties.name] ?? null);
  $: domain = Math.max(1, maxDomain ?? Math.max(1, ...counts.filter((value): value is number => value !== null)));
  $: hasMissing = counts.some(value => value === null);

  // Selection, hover and keyboard-focus outlines trace the real boundary in a layer above every shape.
  // Drawn inside the fill loop, later neighbors covered part of the stroke, and the CSS focus outline
  // was a bounding-box rectangle that neighbors also clipped into broken corners.
  let hovered: string | null = null;
  let focusRing: string | null = null;
  $: shapeOf = new Map(features.map((f) => [f.properties.name, path(f as any) ?? '']));
  $: rings = [
    hovered && hovered !== selectedNeighborhood ? { name: hovered, color: '#0b1d32', width: 1.4, halo: 3.6 } : null,
    shapeOf.has(selectedNeighborhood) ? { name: selectedNeighborhood, color: '#0b1d32', width: 2.4, halo: 5 } : null,
    focusRing ? { name: focusRing, color: '#2c78b2', width: 3, halo: 6 } : null
  ].filter((r): r is { name: string; color: string; width: number; halo: number } => r !== null);
  const format = (value: number | null) => value === null ? 'Not available' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value);

  function fillFor(value: number | null): string {
    if (value === null) return 'url(#missing-neighborhood-context)';
    if (value <= 0) return '#e6edf2';
    return mapColor(value / domain);
  }

  function choose(name: string) { dispatch('select', name); }
  function handleKeydown(event: KeyboardEvent, name: string) {
    arrowNav(event);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(name);
    }
  }
</script>

<div class:compact class="map-visual">
  <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Minneapolis neighborhood map, ${selectedDay ? 'Day ' + selectedDay : 'all days'}, ${metricLabel}`}>
    <title>Neighborhood choropleth: {metricLabel}</title>
    {#if hasMissing}<defs><pattern id="missing-neighborhood-context" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#f5f8fa"/><path d="M0 7L7 0" stroke="#7e98a9" stroke-width="1.5"/></pattern></defs>{/if}
    {#each features as feature, index (feature.properties.name)}
      <path
        d={path(feature as any) ?? ''}
        fill={fillFor(counts[index])}
        stroke="#fff"
        stroke-width="1"
        role="button"
        tabindex={feature.properties.name === tabStop ? 0 : -1}
        aria-label={`${feature.properties.name}: ${format(counts[index])} ${metricLabel}. Select neighborhood.`}
        data-value={counts[index] ?? 'missing'}
        on:click={() => choose(feature.properties.name)}
        on:keydown={(event) => handleKeydown(event, feature.properties.name)}
        on:mouseenter={() => hovered = feature.properties.name}
        on:mouseleave={() => hovered = null}
        on:focus={(event) => focusRing = event.currentTarget.matches(':focus-visible') ? feature.properties.name : null}
        on:blur={() => focusRing = null}
      >
        <title>{feature.properties.name}: {format(counts[index])} {metricLabel}</title>
      </path>
    {/each}
    <g fill="none" stroke-linejoin="round" pointer-events="none" aria-hidden="true">
      {#each rings as ring}<path d={shapeOf.get(ring.name)} stroke="#fff" stroke-width={ring.halo} />{/each}
      {#each rings as ring}<path d={shapeOf.get(ring.name)} stroke={ring.color} stroke-width={ring.width} />{/each}
    </g>
  </svg>
</div>
{#if !compact}
  <div class="map-key"><span>0</span><div class="map-gradient" style:background={MAP_GRADIENT} aria-hidden="true"></div><span>{format(domain)} {metricLabel}</span>{#if hasMissing}<span class="missing-context-key">Hatched: denominator unavailable</span>{/if}</div>
  <p class="mini-note">Darker neighborhoods have higher {metricLabel} in the selected scope. These describe recorded tows, not individual risk.</p>
{/if}

<style>.map-key{flex-wrap:wrap}.missing-context-key{font-size:12px;color:#38566d}</style>
