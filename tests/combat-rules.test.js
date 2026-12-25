import test from 'node:test';
import assert from 'node:assert/strict';
import { applyResistance, effectiveResistance } from '../combat/units/damage.js';
import { Troop } from '../combat/units/troop.js';
import { edgeDistanceBetween, edgeDistanceToPoint, RADIUS_PER_SIZE } from '../combat/units/stats.js';
import { ARENA_TILE_SIZE } from '../combat/units/stats.js';
import { GAME_PARAMS } from '../stats/constants/index.js';

const troopStats = (overrides = {}) => ({
  id: 'test', name: 'Test', attackStyle: 'melee', movementType: 'ground',
  attackTypes: ['ground'], hp: 100, atk: 10, apt: 10, force: 10, armor: 0,
  magicResist: 0, movement: 100, range: 40, sight: 100, attackCost: 10,
  initialAC: 10, acPerTurn: 10, size: 1, mass: 10,
  basicAttack: { damageType: 'physical', scaling: { atk: 1 } },
  ...overrides,
});

test('resistance subtracts flat penetration before applying capped percent penetration', () => {
  assert.equal(effectiveResistance(50, 10, 20), 32);
  assert.equal(applyResistance(100, 50, 'physical', 10, 20), 100 * 100 / 132);
  assert.equal(effectiveResistance(50, 100, 120), 0);
});

test('range calculations use edge-to-edge radii derived from explicit size', () => {
  assert.equal(ARENA_TILE_SIZE, GAME_PARAMS.arena.tileSize);
  assert.equal(RADIUS_PER_SIZE, 14);
  const large = new Troop(troopStats({ size: 2 }), 0, 0, 0);
  const small = new Troop(troopStats({ size: 0.5 }), 1, 50, 0);
  assert.equal(large.collisionRadius, 28);
  assert.equal(small.collisionRadius, 7);
  assert.equal(edgeDistanceBetween(large, small), 15);
  assert.equal(edgeDistanceToPoint(large, 50, 0), 22);
});

test('tenacity stochastically rounds shortened negative-effect duration', () => {
  const unit = new Troop(troopStats({ tenacity: 50 }), 0, 0, 0);
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    unit.addEffect({ id: 'slow', type: 'move-speed', multiplier: 0.5, remainingTurns: 4 });
  } finally {
    Math.random = originalRandom;
  }
  assert.equal(unit.effects[0].remainingTurns, 3);
  assert.equal(unit.effects[0].category, 'debuff');
});

test('same modifier group adds stacks while distinct groups multiply', () => {
  const unit = new Troop(troopStats(), 0, 0, 0);
  unit.addEffect({ id: 'training', modifierKey: 'training', stacking: 'add', statModifiers: { atk: 1.2 }, remainingTurns: 3 });
  unit.addEffect({ id: 'training', modifierKey: 'training', stacking: 'add', statModifiers: { atk: 1.2 }, remainingTurns: 3 });
  unit.addEffect({ id: 'enchantment', modifierKey: 'enchantment', statModifiers: { atk: 1.1 }, remainingTurns: 3 });
  assert.equal(unit.skillStatMultiplier('atk'), 1.4 * 1.1);
});

test('attack preference does not change sight and aggro only changes target priority', () => {
  const attacker = new Troop(troopStats({ sight: 100 }), 0, 0, 0);
  const close = new Troop(troopStats({ aggro: 1 }), 1, 40, 0);
  const farther = new Troop(troopStats({ aggro: 3 }), 1, 80, 0);
  assert.equal(attacker.sightRange, 100);
  assert.equal(attacker.selectTarget([close, farther], { maxRange: 100 }), farther);
  assert.equal(attacker.stats.aggro, 1);
});

test('targetGroup heroes prefers visible heroes but falls back to ordinary targets', () => {
  const attacker = new Troop(troopStats({
    basicAttack: { damageType: 'physical', scaling: { atk: 1 }, targetGroup: 'heroes' },
  }), 0, 0, 0);
  const minion = new Troop(troopStats({ id: 'minion', isMinion: true }), 1, 25, 0);
  const hero = new Troop(troopStats({ id: 'hero' }), 1, 35, 0);

  attacker.focus = minion;
  attacker.validateFocus([minion, hero]);
  assert.equal(attacker.focus, hero);
  assert.deepEqual(attacker.eligibleTargets([minion, hero]), [hero]);

  attacker.focus = minion;
  attacker.validateFocus([minion]);
  assert.equal(attacker.focus, minion);
  assert.deepEqual(attacker.eligibleTargets([minion]), [minion]);

  const distantHero = new Troop(troopStats({ id: 'distant-hero' }), 1, 150, 0);
  assert.equal(attacker.selectTarget([minion, distantHero], { maxRange: attacker.attackRange }), minion);
});

test('attackTypes alone controls whether a melee unit can target air', () => {
  const melee = new Troop({
    id: 'melee-test', name: 'Melee', attackStyle: 'melee', movementType: 'ground',
    attackTypes: ['ground'], hp: 100, atk: 10, apt: 0, force: 0,
    armor: 0, magicResist: 0, movement: 0, range: 20, attackCost: 10,
    initialAC: 10, basicAttack: { damageType: 'physical', scaling: { atk: 1 } },
  }, 0, 0, 0);
  const aerial = { stats: { movementType: 'air' } };
  const ground = { stats: { movementType: 'ground' } };
  assert.equal(melee.canTarget(ground), true);
  assert.equal(melee.canTarget(aerial), false);
  melee.stats.attackTypes = ['ground', 'air'];
  assert.equal(melee.canTarget(aerial), true);
});

test('ground melee cannot target an aerial melee unit unless it is currently hoovering', () => {
  const melee = new Troop(troopStats({ attackTypes: ['ground'] }), 0, 0, 0);
  const aerialMelee = new Troop(troopStats({ movementType: 'air', attackTypes: ['ground', 'air'] }), 1, 40, 0);
  assert.equal(melee.canTarget(aerialMelee), false);
  aerialMelee.addEffect({ id: 'hoovering-test', type: 'hoovering', remainingTurns: 2 });
  assert.equal(melee.canTarget(aerialMelee), true);
});
