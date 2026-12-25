import test from 'node:test';
import assert from 'node:assert/strict';
import { getAbilityCardTargeting, getAbilityForCard } from '../resources/cards/ability_lookup.js';
import { cast } from '../combat/abilities/system.js';

test('ability card lookup tolerates missing or stale ability ids', () => {
  const abilities = { claire_surpression: { id: 'claire_surpression', targeting: 'self' } };
  assert.equal(getAbilityForCard(abilities, { kind: 'ability', abilityId: 'stale-skill-id' }), null);
  assert.equal(getAbilityCardTargeting({ kind: 'ability', abilityId: 'stale-skill-id' }, undefined), null);
});

test('ability card targeting respects overrides and shared defaults', () => {
  assert.equal(getAbilityCardTargeting({ targetingOverride: 'direction' }, { targeting: 'area' }), 'direction');
  assert.equal(getAbilityCardTargeting({}, { heal: true }), 'self');
  assert.equal(getAbilityCardTargeting({}, { targeting: 'unit' }), 'unit');
});

test('casting a card with stale ability data fails cleanly', () => {
  const game = {
    phase: 'battle',
    winner: null,
    abilities: {},
    activePlayer: () => ({ team: 0 }),
  };
  assert.equal(cast(game, { kind: 'ability', abilityId: 'stale-skill-id' }, {}, 0, 0), false);
  assert.match(game.message, /Skill data unavailable/);
});
