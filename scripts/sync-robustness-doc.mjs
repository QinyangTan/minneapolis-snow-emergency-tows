import { readFileSync, writeFileSync } from 'node:fs';

const doc = new URL('../docs/FP4_ROBUSTNESS.md', import.meta.url);
const source = new URL('../static/data/story.json', import.meta.url);
const { indicators, classificationUncertainty } = JSON.parse(readFileSync(source, 'utf8')).robustness;
const multiple = classificationUncertainty.filter(row => row.possibleTypes?.length > 1).length;
const unknown = classificationUncertainty.filter(row => row.possibleTypes == null).length;
const rows = indicators.map(({ label, rho, n, reliableRho, reliableN, omitMin, omitMax }) =>
  `| ${label} | ${n} | ${rho.toFixed(3)} | ${omitMin.toFixed(3)} to ${omitMax.toFixed(3)} | ${reliableN} | ${reliableRho.toFixed(3)} |`
);
const results = [
  '<!-- Generated from static/data/story.json by npm run docs:robustness -->',
  'Spearman correlations use mapped tow records per corrected street kilometer. Coefficients are rounded to three decimals.',
  '',
  '| ACS indicator | All pairs | ρ | Leave-one-event-out ρ | High/Medium pairs | High/Medium ρ |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...rows,
  '',
  `Neighborhoods with multiple possible classifications within the ACS margins of error: ${multiple}. Missing required data: ${unknown}.`,
  'Filtering on reliability changes the sample. Neighborhood associations cannot identify individual drivers or explain why their vehicles were towed.'
];
const before = readFileSync(doc, 'utf8');
const eol = before.includes('\r\n') ? '\r\n' : '\n';
const lines = before.split(eol);
const start = lines.indexOf('## Results in the frozen sample');
const end = lines.indexOf('## Reproduction and verification');
if (start < 0 || end <= start) throw Error('Cannot locate the robustness results section.');
lines.splice(start + 1, end - start - 1, '', ...results, '');
const after = lines.join(eol);
if (after !== before) {
  if (process.argv.includes('--check')) throw Error('Stale results in FP4_ROBUSTNESS.md. Run npm run docs:robustness.');
  writeFileSync(doc, after);
}
console.log('FP4 robustness results match story.json.');
