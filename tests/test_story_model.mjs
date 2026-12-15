import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steps, hourlyPeak, hourlyNarrative, measuredSteps, stormLayout, scatterLayout, placeLabels, topMovers, gapCategory, diverging, firstHoursShare, pieSlices, starAxes, starPoints, HOUR_ORDER, TYPE_ORDER } from '../src/lib/story/storyModel.mjs';

const story = JSON.parse(readFileSync(new URL('../static/data/story.json', import.meta.url)));

test('story data reconciles with the FP2 analysis', () => {
  assert.equal(story.storms.length, 29);
  assert.equal(story.storms.reduce((n, s) => n + s.tows, 0), 27839);
  assert.equal(story.neighborhoods.reduce((n, h) => n + h.snowTows, 0), 5355);
  assert.equal(story.neighborhoods.reduce((n, h) => n + h.ordinaryTows, 0), 1262);
  assert.ok(Math.abs(story.neighborhoods.reduce((n, h) => n + h.gap, 0)) < 1e-6);
});

test('poverty groups keep tied rates together and share city-wide denominators', () => {
  const ungrouped = story.neighborhoods.filter(h => !h.povertyGroup);
  assert.deepEqual(ungrouped.map(h => h.name), ['Humboldt Industrial Area']);
  for (const key of ['snowShare', 'ordinaryShare']) {
    const total = story.povertyGroups.reduce((n, g) => n + g[key], 0) + ungrouped.reduce((n, h) => n + h[key], 0);
    assert.ok(Math.abs(total - 100) < 1e-6, key);
  }
  const groupsByRate = new Map();
  for (const h of story.neighborhoods.filter(h => h.povertyGroup)) {
    const rate = Math.round(h.poverty * 1e6);
    groupsByRate.set(rate, new Set([...(groupsByRate.get(rate) ?? []), h.povertyGroup]));
  }
  assert.ok([...groupsByRate.values()].every(groups => groups.size === 1));
});

test('storm columns stack to their totals and leave one gap slot for quarantined storms', () => {
  const { columns, gapX, y } = stormLayout(story.storms);
  for (const c of columns) {
    const h = c.segments.reduce((n, s) => n + s.h, 0);
    assert.ok(Math.abs((430 - h) - y(c.tows)) < 1e-6);
  }
  assert.ok(gapX > columns.find(c => !c.late && c.name === 'Spruce').x);
  assert.ok(gapX < columns.find(c => c.late).x);
});

test('scatter keeps neighborhoods with data and uses a square-root y scale', () => {
  const { points, y, yMax, xTicks } = scatterLayout(story.neighborhoods, 'noVehicle');
  assert.equal(points.length, 86);
  assert.ok(yMax >= Math.max(30, ...story.neighborhoods.map(h => h.perStreetKm ?? 0)));
  assert.ok(points.every(p => p.y >= 90));
  assert.equal(y(0), 470);
  assert.equal(y(yMax), 90);
  assert.ok(Math.abs(y(yMax / 4) - (470 - 0.5 * 380)) < 1e-9);
  assert.equal(scatterLayout(story.neighborhoods, 'noVehicle', { yMax: 30 }).y(30), 90);
  assert.deepEqual(xTicks, [0, 20, 40, 60]);
});

test('annotated scatter labels never overlap each other, on desktop or phone type, for every x-axis', () => {
  const names = ["Steven's Square - Loring Heights", 'East Bde Maka Ska', 'South Uptown', 'Marcy Holmes', 'Camden Industrial', 'Jordan'];
  const cross = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const right = 560;
  // Desktop type on the full plot, phone type on the shorter phone plot.
  for (const [fontSize, bottom] of [[12, 470], [18, 340]]) for (const xKey of ['noVehicle', 'renters', 'poverty', 'age1824']) {
    const { points } = scatterLayout(story.neighborhoods, xKey, { bottom });
    const items = points.filter(p => names.includes(p.name)).map(p => ({ ...p, label: p.name.split(' - ')[0] }));
    const labels = placeLabels(items, { fontSize, xMax: right + 16, obstacles: points.filter(p => gapCategory(p.row.gap) !== 'flat' || names.includes(p.name)) });
    assert.equal(labels.length, 6);
    labels.forEach((a, i) => labels.slice(i + 1).forEach(b => assert.ok(!cross(a.box, b.box), `${xKey} ${fontSize}px: ${a.label} / ${b.label}`)));
    assert.ok(labels.every(l => l.box.x0 >= 84 && l.box.x1 <= right + 16), `${xKey} ${fontSize}px stays inside the plot`);
  }
});

test('movers, categories and colors follow the share gap', () => {
  const movers = topMovers(story.neighborhoods);
  assert.equal(movers[0].name, 'Marcy Holmes');
  assert.equal(movers.at(-1).name, 'Jordan');
  assert.equal(gapCategory(2), 'gain');
  assert.equal(gapCategory(-2.5), 'loss');
  assert.equal(gapCategory(0.4), 'flat');
  assert.notEqual(diverging(5, 10), diverging(-5, 10));
});

test('every step names a known view and each scene starts with a title', () => {
  const views = new Set(['year', 'year-slice', 'storms', 'storms-avg', 'storms-snow', 'map-snow', 'map-ordinary', 'map-gap', 'dumbbell', 'scatter', 'scatter-notes', 'groups', 'phillips', 'explore', 'hours', 'glyphmap', 'types']);
  assert.ok(steps.every(s => views.has(s.view)));
  for (const scene of [1, 2, 3, 4, 5]) assert.ok(steps.find(s => s.scene === scene).sceneTitle);
});

test('hour profile covers timed storms and peaks right after each rule starts', () => {
  const byDay = story.hours.byDay;
  assert.equal([1, 2, 3].reduce((n, d) => n + byDay[d].reduce((a, b) => a + b, 0), 0), story.hours.tows);
  assert.equal(story.hours.storms.length, 19);
  const peaks = [1, 2, 3].map(d => hourlyPeak(byDay[d]));
  assert.deepEqual(peaks.map(p => p.label), ['11 pm · 801 calls', '12 pm · 1,254 calls', '11 am · 1,088 calls']);
  assert.equal(measuredSteps(story).find(s => s.id === 'hours').body, hourlyNarrative(story.hours));
  const counts = Array(24).fill(0);
  assert.deepEqual(hourlyPeak(counts).hours, []);
  counts[0] = counts[23] = 5;
  assert.deepEqual(hourlyPeak(counts).hours, [23, 0]);
  const peak = (d) => byDay[d].indexOf(Math.max(...byDay[d]));
  assert.ok([22, 23, 0, 1].includes(peak(1)));
  assert.ok(peak(2) >= 9 && peak(2) <= 14 && peak(3) >= 9 && peak(3) <= 14);
  assert.ok(firstHoursShare(byDay[1], 1) > 50);
  assert.equal(new Set(HOUR_ORDER).size, 24);
});

test('neighborhood types partition the city and keep the headline contrast', () => {
  const types = story.neighborhoodTypes;
  assert.deepEqual(types.map(t => t.type), TYPE_ORDER);
  assert.equal(types.reduce((n, t) => n + t.neighborhoods, 0), 86);
  const renter = types.find(t => t.type === 'Young renter area');
  const home = types.find(t => t.type === 'Homeowner / family area');
  assert.ok(renter.snowShare > 2 * renter.streetShare);
  assert.ok(home.streetShare > 3 * home.snowShare);
  for (const t of types) {
    const members=story.neighborhoods.filter(h=>h.type===t.type&&h.population);
    assert.equal(t.neighborhoods,members.length);
    assert.ok(Math.abs(t.snowShare-100*members.reduce((n,h)=>n+h.snowTows,0)/story.totals.mappedSnowTows)<1e-9);
  }
});

test('pie glyphs produce one slice per value', () => {
  const slices = pieSlices([1, 2, 1], 0, 0, 10);
  assert.equal(slices.length, 3);
  assert.equal(pieSlices([0, 0, 0], 0, 0, 10).length, 0);
});

test('star radii use shared scales covering the full sample without clipping', () => {
  const groups = story.neighborhoodTypes;
  const axes = starAxes(groups);
  assert.deepEqual(starAxes([...groups].reverse()), axes);
  for (const row of groups) {
    const points = starPoints(row, 64, 34, 30, axes);
    axes.forEach(({key, max}, i) => {
      assert.ok(max >= row[key] && max > 0, row.type + ' / ' + key);
      const radius = Math.hypot(points[i].x - 64, points[i].y - 34);
      assert.ok(Math.abs(radius / 30 - row[key] / max) < 1e-9);
    });
  }
  const expanded = starAxes([...groups, {poverty: 62, perStreetKm: 13}]);
  assert.equal(expanded.find(a => a.key === 'poverty').max, 70);
  assert.equal(expanded.find(a => a.key === 'perStreetKm').max, 14);
  assert.ok(starAxes([]).every(a => a.max > 0));
});
