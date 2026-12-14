// Pure data helpers for the 3D needle view (no three.js, testable in node).

/** Observed tows for one neighborhood in scope. event: 'all' or an event id; day: 0 (all days) or 1–3. */
export function countFor(properties, event, day) {
  const scope = event === 'all' ? properties : properties.byEvent?.[event];
  const count = !scope ? 0 : day === 0 ? scope.total : scope.days?.[String(day)];
  return Number.isFinite(count) && count >= 0 ? count : 0;
}

/** One row per neighborhood: observed count, street-km and tows per street-km (null when km is unknown). */
export function needleRows(geography, story, event, day) {
  const km = new Map(story.neighborhoods.map((n) => [n.name, n.streetKm]));
  return geography.features.map(({ properties }) => {
    const count = countFor(properties, event, day);
    const streetKm = km.get(properties.name);
    return { name: properties.name, count, streetKm: streetKm ?? null, value: streetKm > 0 ? count / streetKm : null };
  });
}

/**
 * Height domain. Day 1, 2 and 3 share one maximum so switching days never rescales the needles;
 * the three-day total (day 0) is a different quantity and gets its own maximum.
 */
export function needleDomain(geography, story, event, day) {
  const days = day === 0 ? [0] : [1, 2, 3];
  const values = days.flatMap((d) => needleRows(geography, story, event, d).map((r) => r.value ?? 0));
  return Math.max(0, ...values);
}

/** Round ticks from 0 up to (at most) max, about `count` of them. */
export function rulerTicks(max, count = 4) {
  if (!(max > 0)) return [0];
  const raw = max / count, power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw);
  const ticks = [];
  for (let v = 0; v <= max + step * 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

export function heightFor(value, max, worldHeight) {
  return value == null || !(max > 0) ? 0 : (value / max) * worldHeight;
}
