import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';

test('ability hooks resolve a zone by abilityId even when the zone has its own id', () => {
  const game = Object.create(Game.prototype);
  let received;
  game.heroBehaviors = new Map([['rayka', {
    abilities: {
      rayka_storm: {
        onZoneHit: (...args) => { received = args; return 'handled'; },
      },
    },
  }]]);
  game.heroLoads = new Map();
  const caster = { stats: { id: 'rayka' } };
  const zone = { id: 'rayka-storm-17', abilityId: 'rayka_storm' };
  const target = { hp: 50 };

  const result = game.applyHeroHook(caster, 'onZoneHit', zone, target, 12);

  assert.equal(result, 'handled');
  assert.deepEqual(received, [game, caster, zone, target, 12]);
});

test('missing ability hooks are safely ignored', () => {
  const game = Object.create(Game.prototype);
  game.heroBehaviors = new Map([['rayka', { abilities: { rayka_storm: {} } }]]);
  game.heroLoads = new Map();
  const caster = { stats: { id: 'rayka' } };
  assert.equal(
    game.applyHeroHook(caster, 'onZoneHit', { id: 'zone-1', abilityId: 'rayka_storm' }),
    undefined,
  );
});
