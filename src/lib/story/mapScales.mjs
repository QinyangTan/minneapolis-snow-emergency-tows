import { ramp } from './storyModel.mjs';
const numeric = value => typeof value === 'number' && Number.isFinite(value);
export function comparisonScales(rows) {
  const shareMax = Math.max(1, ...rows.flatMap(r => [r.snowShare, r.ordinaryShare]).filter(numeric));
  const gapMax = Math.max(1, ...rows.map(r => r.gap).filter(numeric).map(Math.abs));
  const streetMax = Math.max(1, ...rows.map(r => r.perStreetKm).filter(numeric));
  return {share: Math.ceil(shareMax / 2) * 2, gap: Math.ceil(gapMax / 2) * 2, street: Math.ceil(streetMax / 5) * 5};
}
export function mapColor(value, metric, scales) {
  if (!numeric(value)) return '#eef2f6';
  if (metric === 'gap') return ramp(Math.abs(value) / scales.gap, value >= 0 ? [31,90,138] : [190,98,52]);
  return ramp(value / (metric === 'street' ? scales.street : scales.share));
}
export function mapLegend(metric, scales) {
  const limit = metric === 'gap' ? scales.gap : metric === 'street' ? scales.street : scales.share;
  const ticks = metric === 'gap' ? [-limit, 0, limit] : [0, limit / 2, limit];
  return {ticks, gradient: `linear-gradient(90deg, ${ticks.map((v, i) => `${mapColor(v, metric, scales)} ${i * 50}%`).join(', ')})`};
}
