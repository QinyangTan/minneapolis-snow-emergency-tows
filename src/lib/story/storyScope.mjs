/** Point-of-use sample descriptions; counts come from the loaded frozen story. */
export function scopeFor(view, story) {
  const fmt = n => new Intl.NumberFormat('en-US').format(n);
  if (view.startsWith('year')) return 'Annual context · 2023–2025 City public-street tow totals and snow-tow subsets from accomplishment reports. These totals are separate from the selected event layers below.';
  if (view.startsWith('storms')) return `Timeline · ${story.storms.length} selected events, 2015–2025 · ${fmt(story.totals.stormTows)} records. Layers with all three rule days and usable dates/snowfall are retained; this is not a census of all emergencies.`;
  if (view === 'hours') return `Hourly view · ${story.hours.storms.length} events with usable call times · ${fmt(story.hours.tows)} records. This timed subset is smaller than the ${story.storms.length}-event timeline.`;
  if (view === 'explore') return 'Dashboard · fixed nine-event sample, 2022–2025 · 5,423 citywide records, including 68 without a matched neighborhood. The map represents the other 5,355 records.';
  const base = `Neighborhood views · nine selected events, 2022–2025 · ${fmt(story.totals.mappedSnowTows)} mapped snow-tow records; 68 unmatched records remain in citywide totals.`;
  if (['map-ordinary','map-gap','dumbbell','groups','types'].includes(view)) return `${base} Comparison: ${fmt(story.totals.ordinaryTows)} winter police-stop tow calls, 2016–2026, excluding stored event windows. The declaration calendar is not complete; compare shares, not total volumes.`;
  if (view.startsWith('scatter') || view === 'glyphmap' || view === 'phillips') return `${base} Context analyses use 86 neighborhoods with usable data. Area-level associations do not establish individual risk or causation.`;
  return base;
}
