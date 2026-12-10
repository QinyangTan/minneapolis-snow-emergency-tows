import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry } from 'three';
import { setRuler } from '../src/lib/scene.js';

test('ruler buffer follows the tick count when switching Count and Share', () => {
  for (const [first, second, ticks] of [[66, 100, [0, 50, 100]], [100, 66, [0, 20, 40, 60]]]) {
    const geometry = new BufferGeometry();
    setRuler(geometry, first);
    assert.deepEqual(setRuler(geometry, second), ticks);
    assert.equal(geometry.getAttribute('position').count, 2 + 2 * ticks.length);
  }
});
