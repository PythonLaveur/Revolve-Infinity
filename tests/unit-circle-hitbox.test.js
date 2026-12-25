import test from 'node:test';
import assert from 'node:assert/strict';
import { traceUnitCircle } from '../map/rendering/unit_shape.js';
import { collisionContact, RADIUS_PER_SIZE } from '../combat/units/stats.js';
import { HERO_STATS as REBY_STATS } from '../stats/heroes/reby/stats.js';
import { SUMMON_STATS as ELI_SUMMON_STATS } from '../stats/heroes/eli/summons.js';
import rangedFoundry from '../stats/heroes/reby/abilities/reby_ranged_spawner.js';
import meleeFoundry from '../stats/heroes/reby/abilities/reby_melee_spawner.js';

test('ordinary building icons use a circular canvas path', () => {
  const calls = [];
  const context = {
    beginPath() { calls.push(['beginPath']); },
    arc(...args) { calls.push(['arc', ...args]); },
    rect(...args) { calls.push(['rect', ...args]); },
  };

  traceUnitCircle(context, RADIUS_PER_SIZE * REBY_STATS.size);

  assert.deepEqual(calls, [
    ['beginPath'],
    ['arc', 0, 0, RADIUS_PER_SIZE * REBY_STATS.size, 0, Math.PI * 2],
  ]);
});

test('Reby, Reby foundries, and Eli’s automaton use circular collision radii', () => {
  const buildings = [
    REBY_STATS,
    rangedFoundry.buildingStats,
    meleeFoundry.buildingStats,
    ELI_SUMMON_STATS.golem,
  ];

  for (const [index, stats] of buildings.entries()) {
    assert.equal(stats.isBuilding, true, `${stats.id} should remain marked as a building`);
    assert.equal(stats.collisionShape, undefined, `${stats.id} should use the circular default hitbox`);
    const troop = { x: 0, y: 0, collisionRadius: RADIUS_PER_SIZE * stats.size };
    const neighbor = { x: troop.collisionRadius * 2, y: 0, collisionRadius: troop.collisionRadius };
    assert.equal(collisionContact(troop, neighbor).overlap, 0, `building ${index} should touch by circle radius`);
  }
});
