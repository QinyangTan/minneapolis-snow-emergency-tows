import { readFileSync, writeFileSync } from 'node:fs';

const data = new URL('../static/data/', import.meta.url);
const { neighborhoods } = JSON.parse(readFileSync(new URL('story.json', data), 'utf8'));
const traits = ['noVehicle', 'renters', 'poverty', 'age1824'];
const fields = ['neighborhood', 'snowTows', 'streetKm', 'perStreetKm', 'population',
  'policeStopTows', 'snowSharePct', 'policeStopSharePct', 'differencePp',
  ...traits.flatMap(k => [k + 'Pct', k + 'MoePp', k + 'Period', k + 'Reliability'])];

function cell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"','""') + '"' : text;
}
const rows = neighborhoods.map(h => [
  h.name, h.snowTows, h.streetKm, h.perStreetKm, h.population,
  h.ordinaryTows, h.snowShare, h.ordinaryShare, h.gap,
  ...traits.flatMap(k => [h[k], h.acs[k]?.percentMoe, h.acs[k]?.period, h.acs[k]?.reliability])
]);
const content = [fields, ...rows].map(row => row.map(cell).join(',')).join('\n') + '\n';
const output = new URL('neighborhood-analysis.csv', data);
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== content) {
    throw Error('Run npm run data:csv to refresh the analysis export.');
  }
} else {
  writeFileSync(output, content);
}
console.log('Verified analysis CSV for ' + rows.length + ' neighborhoods.');
