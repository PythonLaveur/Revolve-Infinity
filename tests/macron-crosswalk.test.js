import test from 'node:test';
import assert from 'node:assert/strict';
import { Troop } from '../combat/units/troop.js';
import crosswalkBehavior from '../heroes/macron/abilities/macron_crosswalk.js';
import { HERO_STATS } from '../stats/heroes/macron/stats.js';
import { ABILITY } from '../stats/heroes/macron/abilities/macron_crosswalk.js';

test('Je traverse la rue preview and dash share the same center-to-center maximum', () => {
  const macron = new Troop(HERO_STATS, 0, 500, 300);
  const game = {
    board: { width: 1200, height: 600, macronCrosswalks: [] },
    turns: { turnNumber: 1 },
    abilities: { macron_job: { id: 'macron_job', troop: 'macron', name: 'Je trouve un boulot' } },
    players: [{ abilityHand: { addTemporary: () => ({}) } }],
  };

  assert.equal(ABILITY.range, 140);
  assert.equal(ABILITY.preview.rangeFromCenter, true);
  assert.equal(crosswalkBehavior.castAbility(game, macron, ABILITY, { x: 900, y: 300 }).handled, true);
  const endpoint = macron.waypoints.at(-1);
  assert.ok(Math.abs(Math.hypot(endpoint.x - macron.x, endpoint.y - macron.y) - ABILITY.range) < 0.01);
});
