import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { countFor, needleRows, needleDomain, rulerTicks, heightFor } from '../src/lib/needleCity/model.mjs';

const geography = { features: [
  { properties: { name: 'A', total: 30, days: { 1: 5, 2: 20, 3: 5 }, byEvent: { E1: { total: 12, days: { 1: 2, 2: 8, 3: 2 } } } } },
  { properties: { name: 'B', total: 6, days: { 1: 4, 2: 1, 3: 1 }, byEvent: {} } },
  { properties: { name: 'C', total: 3, days: { 1: 1, 2: 1, 3: 1 }, byEvent: {} } }
] };
const story = { neighborhoods: [{ name: 'A', streetKm: 10 }, { name: 'B', streetKm: 2 }, { name: 'C', streetKm: 0 }] };

test('counts follow event and day scope', () => {
  const a = geography.features[0].properties;
  assert.equal(countFor(a, 'all', 0), 30);
  assert.equal(countFor(a, 'all', 2), 20);
  assert.equal(countFor(a, 'E1', 2), 8);
  assert.equal(countFor(a, 'Missing', 2), 0);
});

test('rate is tows per street-km and unknown km gives no needle', () => {
  const rows = needleRows(geography, story, 'all', 1);
  assert.deepEqual(rows.map((r) => r.value), [0.5, 2, null]);
  assert.equal(rows[2].count, 1);
});

test('days 1-3 share one height domain; the three-day total has its own', () => {
  assert.equal(needleDomain(geography, story, 'all', 1), 2);   // B day 1 = 4/2
  assert.equal(needleDomain(geography, story, 'all', 3), 2);   // same scale on every day
  assert.equal(needleDomain(geography, story, 'all', 0), 3);   // A total 30/10, B 6/2
});

test('ticks are round and never exceed the maximum', () => {
  assert.deepEqual(rulerTicks(17), [0, 5, 10, 15]);
  assert.deepEqual(rulerTicks(2.4), [0, 1, 2]);
  assert.deepEqual(rulerTicks(0), [0]);
  assert.equal(heightFor(5, 10, 6), 3);
  assert.equal(heightFor(null, 10, 6), 0);
});

test('checked-in geometry covers every mapped neighborhood', () => {
  const geometry = JSON.parse(fs.readFileSync(new URL('../static/3d/needle-city-geometry.json', import.meta.url)));
  const mapped = JSON.parse(fs.readFileSync(new URL('../static/data/neighborhoods.geojson', import.meta.url)));
  assert.deepEqual(new Set(geometry.neighborhoods.map((n) => n.name)), new Set(mapped.features.map((f) => f.properties.name)));
  for (const n of geometry.neighborhoods) assert.ok(n.polygons.length && n.anchor.every(Number.isFinite), n.name);
});
