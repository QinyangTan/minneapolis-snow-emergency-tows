import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dashboardName, readView, viewLink} from '../demo/src/lib/viewLink.mjs';

const load = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const names = load('static/data/summary.json').events.map(row => row.id);
const areas = load('static/data/neighborhoods.geojson').features.map(f => f.properties.name);
const demo = load('demo/public/data/snow-emergencies.json').events;

test('all nine shared events and all mapped neighborhoods can round-trip', () => {
  assert.deepEqual(demo.map(d=>dashboardName(d.event.name)).filter(n=>n!=='Omega').sort(), [...names].sort());
  for (const dataset of demo) {
    assert.deepEqual(dataset.neighborhoods.map(n=>n.name).sort(), [...areas].sort());
    if (dataset.event.name === 'Omega') continue;
    for (const neighborhood of areas) {
      const state = { event:dashboardName(dataset.event.name), day:3, neighborhood,
        brushMin:40, brushMax:55, measure:'area', attribute:'poverty' };
      const {search} = new URL(viewLink('3d', state));
      assert.deepEqual(readView(search, names, areas), state);
    }
  }
});

test('ignore invalid or unsupported fields and never use an external return URL', () => {
  const defaults = readView('', names, areas);
  for (const query of [
    '?event=Omega&day=4&neighborhood=Nowhere&brushMin=95&brushMax=5',
    '?event=Unknown&measure=bad&attribute=bad&brushMax=12&return=https://example.org',
    '?brushMin=-1&brushMax=101&day=NaN'
  ]) assert.deepEqual(readView(query, names, areas), defaults);
  assert.equal(viewLink('2d', {...defaults, return:'https://example.org'}), 'https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#focus-dashboard');
});
