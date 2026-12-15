import { displayNumber } from '../displayNumber.mjs';
/** Pure story model: scroll steps, scales and layouts for the FP3 scroll story. */

export const W = 760;
export const H = 540;

export const DAY_COLORS = { 1: '#1f5a8a', 2: '#2c78b2', 3: '#9cc3e0' };
export const PHILLIPS = ['Midtown Phillips', 'Phillips West', 'Ventura Village', 'East Phillips'];

export const steps = [
  { id: 'year', scene: 1, sceneTitle: 'The hook', view: 'year',
    title: 'Three days of changing parking rules',
    body: 'When heavy snow falls, Minneapolis declares a Snow Emergency. For three days, parking rules change street by street. Cars parked in the wrong place get towed. Each bar is one year of street tows.' },
  { id: 'year-slice', scene: 1, view: 'year-slice',
    title: 'In 2025, about 1 in 9 tows was a snow tow',
    body: 'Snow-emergency tows were 3.7% of street tows in 2023 and 2.2% in 2024, then 10.9% in 2025: 3,650 cars, by the City’s annual reports. So when do these tows happen, where, and why there?' },
  { id: 'storms', scene: 2, sceneTitle: 'When', view: 'storms', question: 'When do snow tows happen?',
    title: 'Each storm, one column',
    body: 'Here are 29 storms from 2015 to 2025, oldest on the left. Each column is split into the three rule days: Day 1 snow routes, Day 2 even side, Day 3 odd side. Hover a column to see that storm.' },
  { id: 'storms-avg', scene: 2, view: 'storms-avg',
    title: 'Recent storms record fewer tows',
    body: 'The dashed lines show the average storm: about 1,140 tows in 2015–20 and about 610 in 2022–25. Day 2 is the busiest day in 22 of 29 storms. Careful: some recent records are incomplete, so part of this drop may be missing data.' },
  { id: 'storms-snow', scene: 2, view: 'storms-snow',
    title: 'Snowfall has a weak association in this sample',
    body: 'The gray squares show MSP airport snowfall on Day 1 and the two preceding days. Darker means more snow. Across these selected events the association with recorded tows is weak (Spearman ρ = −0.21); this does not rule out a weather effect.' },
  { id: 'hours', scene: 2, view: 'hours', answer: true,
    title: 'When do tow calls peak?',
    body: 'Compare the busiest clock hour on each rule day with the start of parking restrictions.' },
  { id: 'map-snow', scene: 3, sceneTitle: 'Where', view: 'map-snow', question: 'Where do snow tows land?',
    title: 'Where snow tows land',
    body: 'Darker areas hold a bigger share of the 5,355 snow tows we could map from the nine FP1 study-sample storms. Marcy Holmes, next to the University, holds 10.8% by itself.' },
  { id: 'map-ordinary', scene: 3, view: 'map-ordinary',
    title: 'Where police-stop tows land',
    body: 'The same map for 1,262 winter tows that followed a police stop, outside the documented Snow Emergency windows (2016–2025). Most began as suspicious-vehicle calls, not parking violations. They cluster in North Minneapolis and Phillips.' },
  { id: 'map-gap', scene: 3, view: 'map-gap',
    title: 'Two different maps',
    body: 'Blue areas hold a larger share of snow tows than of police-stop tows; orange areas the reverse. Only 3 neighborhoods make both top-10 lists. These are different kinds of tows, so the map compares where each lands, not a storm effect.' },
  { id: 'glyphmap', scene: 3, view: 'glyphmap', answer: true,
    title: 'Snow tows pile up in student and young-renter areas',
    body: 'Each pie sits on a neighborhood: bigger pie, more snow tows; slices show Day 1, 2 and 3. The color behind it is the neighborhood type. The biggest pies cluster around the University, Uptown, Loring Park and Powderhorn.' },
  { id: 'dumbbell', scene: 3, view: 'dumbbell',
    title: 'The biggest swings',
    body: 'Marcy Holmes’ share is 9.7 points higher for snow tows than for police-stop tows; Jordan’s is 6.1 points lower. Click a row to follow that neighborhood for the rest of the page.' },
  { id: 'types', scene: 4, sceneTitle: 'Why', view: 'types', question: 'Why there?', answer: true,
    title: 'Neighborhood types: street share and tow share',
    body: 'Each star shows a type’s profile. Group percentages use the matching ACS universe. These are neighborhood associations, not evidence that a resident characteristic causes towing.' },
  { id: 'scatter', scene: 4, view: 'scatter',
    title: 'Fewer cars per home, more tows per street',
    body: 'Each dot is a neighborhood, moved here from the map. Further right: more homes without a car. Higher: more snow tows per kilometer of street. Color is the neighborhood type.' },
  { id: 'scatter-notes', scene: 4, view: 'scatter-notes',
    title: 'The pattern is strong but not perfect',
    body: 'Compare neighborhood traits with snow tows per kilometer of public street.' },
  { id: 'groups', scene: 4, view: 'groups',
    title: 'It is not simply “poorer means more”',
    body: 'Five groups keep tied poverty rates together. Each share uses all 87 neighborhoods as its denominator. Snow tows per street-km peak in the second-poorest group; police-stop tows are most concentrated in the poorest.' },
  { id: 'phillips', scene: 4, view: 'phillips',
    title: 'One puzzle we cannot explain yet',
    body: 'Midtown Phillips, Phillips West, Ventura Village and East Phillips have density and renter shares similar to South Uptown, but far more poverty (28–42% vs 12%) and car-free homes (21–36% vs 12%). Yet they record 0–21 snow tows each, while South Uptown records 356.' },
  { id: 'explore', scene: 5, sceneTitle: 'Explore', view: 'explore',
    title: 'Now explore your neighborhood',
    body: 'The dashboard uses a fixed nine-event subset for linked neighborhood comparisons, rather than all 29 timeline events. Pick an event, a rule day and a neighborhood. The findings explorer replays each chart with its own controls.' }
];

export const TYPE_ORDER = ['Student area', 'Young renter area', 'Lower-income area', 'Mixed area', 'Homeowner / family area'];
export const TYPE_COLORS = {
  'Student area': '#7b5ea7',
  'Young renter area': '#1f8a8a',
  'Lower-income area': '#c98a2b',
  'Mixed area': '#6f8fbf',
  'Homeowner / family area': '#a9b4bf'
};

/** Hour columns run 6 am to 5 am so the Day 1 night peak stays in one block. */
export const HOUR_ORDER = [...Array.from({ length: 18 }, (_, i) => i + 6), 0, 1, 2, 3, 4, 5];
export function hourLabel(h) {
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}
// Group ties in display order. A row without calls has no peak hour.
export function hourlyPeak(counts) {
  const count = Math.max(0, ...counts);
  const hours = HOUR_ORDER.filter(h => count > 0 && counts[h] === count);
  const time = hours.map(h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`).join(' and ');
  const label = count ? `${time} · ${fmt0.format(count)} ${count === 1 ? 'call' : 'calls'}${hours.length > 1 ? ' each' : ''}` : 'No calls';
  return { count, hours, time, label };
}

export function hourlyNarrative(hours) {
  const peaks = [1, 2, 3].map(d => {
    const peak = hourlyPeak(hours.byDay[d]);
    if (!peak.count) return `Day ${d} has no calls`;
    return `Day ${d} at ${peak.time} (${fmt0.format(peak.count)}${peak.hours.length > 1 ? ' each' : ''})`;
  });
  return `Across ${hours.storms.length} storms with call times, the busiest hours were ${peaks[0]}, ${peaks[1]} and ${peaks[2]}. Counts reflect the hour of the call.`;
}

/** Share of a day's tows in the first four hours after its rule starts (9 pm Day 1, 8 am Days 2–3). */
export function firstHoursShare(counts, day) {
  const start = day === 1 ? 21 : 8;
  const total = counts.reduce((a, b) => a + b, 0);
  const first = [0, 1, 2, 3].reduce((n, k) => n + counts[(start + k) % 24], 0);
  return total ? (100 * first) / total : 0;
}

/** Pie glyph: SVG path per slice for values around (cx, cy). */
export function pieSlices(values, cx, cy, r) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total || r <= 0) return [];
  let angle = -Math.PI / 2;
  return values.map((v, i) => {
    const a0 = angle;
    angle += (v / total) * Math.PI * 2;
    if (v === total) return { i, d: `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z` };
    const large = angle - a0 > Math.PI ? 1 : 0;
    const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
    const p1 = [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    return { i, d: v ? `M ${cx} ${cy} L ${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} Z` : '' };
  });
}

// Every group uses the same five scales. Round up across groups, never per row.
const STAR_SPOKES = [
  { key: 'renters', label: 'Renters', step: 10 },
  { key: 'noVehicle', label: 'No car', step: 10 },
  { key: 'poverty', label: 'Poverty', step: 10 },
  { key: 'age1824', label: 'Age 18–24', step: 10 },
  { key: 'perStreetKm', label: 'Tows/km', step: 2 }
];

export function starAxes(groups) {
  return STAR_SPOKES.map(({key, label, step}) => {
    const peak = Math.max(step, ...groups.map(row => row[key] ?? 0));
    const max = Math.ceil(peak / step) * step;
    return { key, label, max, unit: key === 'perStreetKm' ? '' : '%' };
  });
}

export function starPoints(row, cx, cy, r, axes = starAxes([row])) {
  return axes.map((a, i) => {
    const t = (row[a.key] ?? 0) / a.max;
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
    return { x: cx + r * t * Math.cos(ang), y: cy + r * t * Math.sin(ang), ax: cx + r * Math.cos(ang), ay: cy + r * Math.sin(ang), label: a.label };
  });
}

export const fmt = { format: value => displayNumber(value, 1, 3) };
export const fmt0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Linear scale. */
export function linear(d0, d1, r0, r1) {
  const k = (r1 - r0) / ((d1 - d0) || 1);
  return (v) => r0 + (v - d0) * k;
}

/** Storm columns: equal slots in date order with one empty slot for the quarantined 2020–22 storms. */
export function stormLayout(storms, { x0 = 70, x1 = 740, top = 110, base = 430, max = 2000, gapBefore = '2022-01-01' } = {}) {
  const gapIndex = storms.findIndex((s) => s.start >= gapBefore);
  const slots = storms.length + (gapIndex >= 0 ? 1 : 0);
  const slot = (x1 - x0) / slots;
  const width = Math.max(4, slot * 0.68);
  const y = linear(0, max, base, top);
  const columns = storms.map((s, i) => {
    const pos = i + (gapIndex >= 0 && i >= gapIndex ? 1 : 0);
    const x = x0 + pos * slot + (slot - width) / 2;
    let cursor = base;
    const segments = [1, 2, 3].map((day) => {
      const h = base - y(s['day' + day]);
      cursor -= h;
      return { day, y: cursor, h };
    });
    return { ...s, x, width, center: x + width / 2, top: y(s.tows), segments, late: s.start >= gapBefore };
  });
  const gapX = gapIndex >= 0 ? x0 + gapIndex * slot + slot / 2 : null;
  return { columns, gapX, y, slot };
}

export function mean(values) {
  return values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
}

/** Snowfall bins in millimetres (3-day totals), shown in centimetres. */
export function snowColor(mm) {
  if (mm < 130) return '#eef2f6';
  if (mm < 200) return '#c9d3dd';
  if (mm < 270) return '#93a3b4';
  return '#5b6e82';
}

export function gapCategory(gap) {
  if (gap >= 2) return 'gain';
  if (gap <= -2) return 'loss';
  return 'flat';
}

/** Sequential ramp from snow white to a deep colour, t in [0,1]. */
export function ramp(t, to = [24, 80, 112], from = [232, 240, 246]) {
  const c = from.map((f, i) => Math.round(f + (to[i] - f) * Math.min(1, Math.max(0, t))));
  return `rgb(${c.join(',')})`;
}

/** Diverging: gains blue (snow), losses slate (police-stop, same hue as its own map), zero near white. */
export function diverging(value, limit) {
  const t = Math.min(1, Math.abs(value) / limit);
  return value >= 0 ? ramp(Math.sqrt(t), [31, 90, 138]) : ramp(Math.sqrt(t), [58, 70, 86]);
}

/** Scatter: x is a percent attribute, y is snow tows per street-km on a square-root scale (top: next 10 above the data, at least 30). */
export function scatterLayout(rows, xKey, { left = 80, right = 560, top = 90, bottom = 470, yMax } = {}) {
  const usable = rows.filter((r) => r[xKey] != null && r.perStreetKm != null && r.population);
  yMax ??= Math.max(30, Math.ceil(Math.max(...usable.map((r) => r.perStreetKm)) / 10) * 10);
  const raw = Math.max(...usable.map((r) => r[xKey]));
  const tickStep = raw <= 60 ? 20 : 25;
  const xMax = Math.max(tickStep, Math.ceil(raw / tickStep) * tickStep);
  const x = linear(0, xMax, left, right);
  const y = (v) => bottom - (Math.sqrt(Math.max(0, v)) / Math.sqrt(yMax)) * (bottom - top);
  const popMax = Math.max(...usable.map((r) => r.population));
  const points = usable.map((r) => ({ name: r.name, x: x(r[xKey]), y: y(r.perStreetKm), r: 3 + 9 * Math.sqrt(r.population / popMax), row: r }));
  return { points, x, y, xMax, yMax, xTicks: Array.from({ length: xMax / tickStep + 1 }, (_, i) => i * tickStep) };
}

/**
 * Greedy dot-label placement: right, left, above, below, then the four diagonals of each dot. The first spot
 * inside [xMin, xMax] that touches no earlier label and no obstacle dot wins. Width is estimated at 0.6em per character.
 */
export function placeLabels(items, { fontSize = 12, obstacles = [], xMin = 84, xMax = 580 } = {}) {
  const placed = [];
  const onLabel = (b) => placed.some((p) => b.x0 < p.x1 && b.x1 > p.x0 && b.y0 < p.y1 && b.y1 > p.y0);
  const onDot = (b, self) => obstacles.some((o) => o.name !== self && o.x + o.r > b.x0 && o.x - o.r < b.x1 && o.y + o.r > b.y0 && o.y - o.r < b.y1);
  return items.map((p) => {
    const w = p.label.length * fontSize * 0.6;
    const up = p.y - p.r - 5, down = p.y + p.r + fontSize + 1;
    const options = [
      { x: p.x + p.r + 4, y: p.y + 4, anchor: 'start', x0: p.x + p.r + 4 },
      { x: p.x - p.r - 4, y: p.y + 4, anchor: 'end', x0: p.x - p.r - 4 - w },
      { x: p.x, y: up, anchor: 'middle', x0: p.x - w / 2 },
      { x: p.x, y: down, anchor: 'middle', x0: p.x - w / 2 },
      { x: p.x, y: up, anchor: 'start', x0: p.x },
      { x: p.x, y: down, anchor: 'start', x0: p.x },
      { x: p.x, y: up, anchor: 'end', x0: p.x - w },
      { x: p.x, y: down, anchor: 'end', x0: p.x - w }
    ].map((o) => ({ ...o, box: { x0: o.x0, x1: o.x0 + w, y0: o.y - fontSize, y1: o.y + 2 } }));
    const fits = options.filter((o) => o.box.x0 >= xMin && o.box.x1 <= xMax && !onLabel(o.box));
    // Covering a dot is the lesser evil (labels carry a white halo); covering another label is not.
    const best = fits.find((o) => !onDot(o.box, p.name)) ?? fits[0] ?? options[0];
    placed.push(best.box);
    return { name: p.name, label: p.label, x: best.x, y: best.y, anchor: best.anchor, box: best.box };
  });
}

/** Top movers for the dumbbell: six largest gains, four largest losses. */
export function topMovers(rows, gains = 6, losses = 4) {
  const sorted = [...rows].sort((a, b) => b.gap - a.gap);
  return [...sorted.slice(0, gains), ...sorted.slice(-losses)];
}

export const X_ATTRIBUTES = {
  noVehicle: 'Households without a vehicle (%)',
  renters: 'Renter households (%)',
  poverty: 'People below poverty (%)',
  age1824: 'Residents aged 18–24 (%)'
};

/** Bind affected story claims to the current verified calculations. */
export function measurementNarrative(story) {
 const types=story.neighborhoodTypes;
 const young=types.find(t=>t.type==='Young renter area');
 const home=types.find(t=>t.type==='Homeowner / family area');
 const strongest=[...story.associations].sort((a,b)=>b.rho-a.rho)[0];
 const street=story.associations.find(a=>a.key==='street_km');
 const pct=v=>v.toFixed(1);
 return {
  title:`Young renter areas: ${pct(young.streetShare)}% of streets, ${pct(young.snowShare)}% of snow tows`,
  types:`Across ${types.reduce((n,t)=>n+t.neighborhoods,0)} neighborhoods with usable context, young renter areas have ${pct(young.streetShare)}% of streets and ${pct(young.snowShare)}% of snow tows. Homeowner and family areas have ${pct(home.streetShare)}% and ${pct(home.snowShare)}%, respectively. These are neighborhood associations, not causes.`,
  association:`${strongest.label} has the strongest positive association among tested indicators (ρ = ${strongest.rho.toFixed(2)}). Street length has ρ = ${street.rho.toFixed(2)}. ${story.robustness ? `For ${strongest.label.toLowerCase()}, retaining High/Medium ACS reliability gives ρ = ${story.robustness.indicators.find(i=>i.label===strongest.label)?.reliableRho?.toFixed(2) ?? 'unavailable'}.` : ''} These associations do not establish causation; check sample and ACS sensitivity below.`
 };
}
export function measuredSteps(story) {
  const text = measurementNarrative(story);
  return steps.map(step => {
    if (step.id === 'hours') return { ...step, body: hourlyNarrative(story.hours) };
    if (step.id === 'types') return { ...step, title: text.title, body: text.types };
    if (step.id === 'scatter-notes') return { ...step, body: text.association };
    return step;
  });
}

export function selectedAssociation(story, key) {
  const field = { noVehicle: 'no_vehicle_pct', renters: 'renter_pct', poverty: 'poverty_pct', age1824: 'age_18_24_pct' }[key];
  const stat = story.associations.find(a => a.key === field);
  if (!stat) return 'No correlation available for this indicator.';
  const sub = story.robustness.indicators.find(a => a.key === key);
  const result = `${stat.label} and tows per street-km · Spearman ρ = ${stat.rho.toFixed(3)} across ${stat.n} neighborhoods. 95% bootstrap interval ${stat.low.toFixed(2)} to ${stat.high.toFixed(2)}.`;
  return sub ? result + ` High/Medium reliability only · ρ = ${sub.reliableRho.toFixed(3)} across ${sub.reliableN} neighborhoods.` : result;
}
