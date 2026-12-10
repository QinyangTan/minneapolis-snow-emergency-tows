/** Pure story model: scroll steps, scales and layouts for the FP3 scroll story. */

export const W = 760;
export const H = 540;

export const DAY_COLORS = { 1: '#1f5a8a', 2: '#2f7db8', 3: '#9cc3e0' };
export const PHILLIPS = ['Midtown Phillips', 'Phillips West', 'Ventura Village', 'East Phillips'];

export const steps = [
  { id: 'year', scene: 1, sceneTitle: 'The hook', view: 'year',
    title: 'Three days of changing parking rules',
    body: 'When heavy snow falls, Minneapolis declares a Snow Emergency. For three days, parking rules change street by street. Cars parked in the wrong place get towed. Each bar is one year of street tows.' },
  { id: 'year-slice', scene: 1, view: 'year-slice',
    title: 'In 2025, about 1 in 9 tows was a snow tow',
    body: 'Snow tows were 3.7% of street tows in 2023 and 2.2% in 2024. In 2025 they jumped to 10.9%: 3,650 cars in just three storms. So when do these tows happen, where, and why there?' },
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
    title: 'Tow counts peak after each rule starts',
    body: 'Hour by hour across 19 storms with exact times: Day 1 tows peak from 10 pm to 2 am, right after the 9 pm start. Days 2 and 3 peak in late morning, after the 8 am start.' },
  { id: 'map-snow', scene: 3, sceneTitle: 'Where', view: 'map-snow', question: 'Where do snow tows land?',
    title: 'Where snow tows land',
    body: 'Darker areas hold a bigger share of the 5,355 snow tows we could map. Marcy Holmes, next to the University, holds 10.8% by itself.' },
  { id: 'map-ordinary', scene: 3, view: 'map-ordinary',
    title: 'Where police-stop tows land',
    body: 'Now the same map for 1,332 winter police-stop calls ending in a tow, outside the stored event windows. These are not all ordinary parking-enforcement tows. Their shares concentrate farther north and in Phillips.' },
  { id: 'map-gap', scene: 3, view: 'map-gap',
    title: 'Two different maps',
    body: 'Blue areas get a bigger share of tows during storms. Orange areas get a smaller share. Only 3 neighborhoods are in both top-10 lists.' },
  { id: 'glyphmap', scene: 3, view: 'glyphmap', answer: true,
    title: 'Snow tows pile up in student and young-renter areas',
    body: 'Each pie sits on a neighborhood: bigger pie, more snow tows; slices show Day 1, 2 and 3. The color behind it is the neighborhood type. The biggest pies cluster around the University, Uptown, Loring Park and Powderhorn.' },
  { id: 'dumbbell', scene: 3, view: 'dumbbell',
    title: 'The biggest swings',
    body: 'Marcy Holmes gains 9.6 points of share in storms; Jordan loses 5.9. Click a row to follow that neighborhood for the rest of the page.' },
  { id: 'types', scene: 4, sceneTitle: 'Why', view: 'types', question: 'Why there?', answer: true,
    title: 'Neighborhood types: street share and tow share',
    body: 'Each star shows a type’s profile. Group percentages use the matching ACS universe. These are neighborhood associations, not evidence that a resident characteristic causes towing.' },
  { id: 'scatter', scene: 4, view: 'scatter',
    title: 'Fewer cars per home, more tows per street',
    body: 'Each dot is a neighborhood, moved here from the map. Further right: more homes without a car. Higher: more snow tows per kilometer of street. Color is the neighborhood type.' },
  { id: 'scatter-notes', scene: 4, view: 'scatter-notes',
    title: 'The pattern is strong but not perfect',
    body: 'Households without a vehicle have the strongest positive association among the tested indicators (ρ = 0.47). East Bde Maka Ska has few car-free homes but many recorded tows. Visitor parking is one untested explanation; the data do not identify who parked there.' },
  { id: 'groups', scene: 4, view: 'groups',
    title: 'It is not simply “poorer means more”',
    body: 'Sorted by poverty into five groups, the richest group gets almost no snow tows. But snow tows peak in the lower-middle group. Police-stop tow share peaks in the poorest group.' },
  { id: 'phillips', scene: 4, view: 'phillips',
    title: 'One puzzle we cannot explain yet',
    body: 'The four Phillips neighborhoods are poor, dense and full of renters, like South Uptown. Yet they record 0–21 snow tows each, while South Uptown records 356.' },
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

/** Star glyph: one spoke per trait, value already scaled to [0,1]. */
export const STAR_AXES = [
  { key: 'renters', label: 'Renters', max: 100 },
  { key: 'noVehicle', label: 'No car', max: 40 },
  { key: 'poverty', label: 'Poverty', max: 40 },
  { key: 'age1824', label: 'Age 18–24', max: 60 },
  { key: 'perStreetKm', label: 'Tows/km', max: 8 }
];
export function starPoints(row, cx, cy, r) {
  return STAR_AXES.map((a, i) => {
    const t = Math.min(1, Math.max(0, (row[a.key] ?? 0) / a.max));
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / STAR_AXES.length;
    return { x: cx + r * t * Math.cos(ang), y: cy + r * t * Math.sin(ang), ax: cx + r * Math.cos(ang), ay: cy + r * Math.sin(ang), label: a.label };
  });
}

export const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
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

/** Diverging: gains blue, losses orange, zero near white. */
export function diverging(value, limit) {
  const t = Math.min(1, Math.abs(value) / limit);
  return value >= 0 ? ramp(Math.sqrt(t), [31, 90, 138]) : ramp(Math.sqrt(t), [190, 98, 52]);
}

/** Scatter: x is a percent attribute, y is snow tows per street-km on a square-root scale. */
export function scatterLayout(rows, xKey, { left = 80, right = 560, top = 90, bottom = 470, yMax = 30 } = {}) {
  const usable = rows.filter((r) => r[xKey] != null && r.perStreetKm != null && r.population);
  const raw = Math.max(...usable.map((r) => r[xKey]));
  const tickStep = raw <= 60 ? 20 : 25;
  const xMax = Math.max(tickStep, Math.ceil(raw / tickStep) * tickStep);
  const x = linear(0, xMax, left, right);
  const y = (v) => bottom - (Math.sqrt(Math.max(0, v)) / Math.sqrt(yMax)) * (bottom - top);
  const popMax = Math.max(...usable.map((r) => r.population));
  const points = usable.map((r) => ({ name: r.name, x: x(r[xKey]), y: y(r.perStreetKm), r: 3 + 9 * Math.sqrt(r.population / popMax), row: r }));
  return { points, x, y, xMax, xTicks: Array.from({ length: xMax / tickStep + 1 }, (_, i) => i * tickStep) };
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
export function measuredSteps(story){const text=measurementNarrative(story);return steps.map(s=>s.id==='types'?{...s,title:text.title,body:text.types}:s.id==='scatter-notes'?{...s,body:text.association}:s);}
