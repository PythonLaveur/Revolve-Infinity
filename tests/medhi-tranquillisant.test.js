import test from 'node:test';
import assert from 'node:assert/strict';
import { Troop } from '../combat/units/troop.js';
import { HERO_STATS } from '../stats/heroes/medhi/stats.js';
import { ABILITY } from '../stats/heroes/medhi/abilities/medhi_tranquillisant.js';
import behavior from '../heroes/medhi/abilities/medhi_tranquillisant.js';

test('Tranquillisant aims to its displayed range and stops at the first fixed obstacle', () => {
  const medhi = new Troop(HERO_STATS, 0, 300, 250);
  medhi.stunned = false;
  const game = {
    board: { width: 1000, height: 500, troops: [medhi] },
    isPathSegmentClear: (_start, end) => end.x <= 340,
  };

  assert.equal(ABILITY.range, 70);
  assert.deepEqual(behavior.validateAbility(game, medhi, ABILITY, null, null, 900, 250), { valid: true });
  assert.equal(behavior.castAbility(game, medhi, ABILITY, { x: 900, y: 250 }).handled, true);
  assert.ok(Math.abs(medhi.waypoints[0].x - 340) < 0.01);
  assert.equal(medhi.ignoreUnitCollisions, true);
  assert.equal(medhi.resolveUnitCollisionsOnStop, true);
});
