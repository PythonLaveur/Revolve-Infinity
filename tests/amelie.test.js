import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { onBasicAttack as applyAmeliePassiveAttack } from '../heroes/amelie/passive.js';
import { AbilityCard } from '../resources/cards/ability_card.js';

test('Amélie passive safely ignores an effect-immune neutral target', () => {
  const amelie = { id: 'amelie-test', team: 0, stats: { id: 'amelie' } };
  const neutralDragon = {
    isNeutralDragonTarget: true,
    hp: 100,
    effects: [],
    addEffect: () => false,
  };

  assert.doesNotThrow(() => applyAmeliePassiveAttack({}, amelie, neutralDragon));
});

test('Amélie baffe stacks burst through shared damage and deal Opprobre', async () => {
  const game = new Game();
  const behavior = await loadHeroBehavior('amelie');
  game.heroBehaviors.set('amelie', behavior);
  const amelie = new Troop(game.stats.amelie, 0, 500, 300);
  const target = new Troop(game.stats.rookie, 1, 540, 300);
  game.board.addTroop(amelie);
  game.board.addTroop(target);

  for (let hit = 0; hit < 4; hit++)
    game.applyHeroHook(amelie, 'onBasicAttack', target, 15, game.stats.amelie.basicAttack, [target]);

  assert.equal(target.effects.some((effect) => effect.type === 'amelie-baffe'), false);
  assert.ok(target.psychologicalMeters.opprobrium.amount > 0);
  assert.ok(game.board.attackAnimations.some((animation) => animation.spriteKey === 'amelieBaffeHit'));
});

test('Amélie heals on Opprobre burst and her camera disables automatic movement', async () => {
  const game = new Game();
  const behavior = await loadHeroBehavior('amelie');
  game.heroBehaviors.set('amelie', behavior);
  const amelie = new Troop(game.stats.amelie, 0, 500, 300);
  const target = new Troop(game.stats.rookie, 1, 600, 300);
  amelie.hp -= 30;
  game.board.addTroop(amelie);
  game.board.addTroop(target);

  game.applyPsychologicalDamage(target, 'opprobrium', target.maxHp * 0.5, amelie);
  assert.ok(amelie.hp > amelie.maxHp - 30);

  const camera = game.abilities.amelie_vous_etes_filmes;
  const module = behavior.abilities[camera.id];
  module.castAbility(game, amelie, camera, { x: 700, y: 300 });
  amelie.focus = target;
  amelie.stunned = false;
  game.executeBeginningMovement(game.players[0], { units: [amelie], applyMomentum: false });
  assert.equal(amelie.focus, null);
  assert.equal(amelie.isMoving(), false);
});

test('Amélie basic attacks stay finite when a target has invalid penetration modifiers', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('amelie', await loadHeroBehavior('amelie'));
  const amelie = new Troop(game.stats.amelie, 0, 500, 300);
  const target = new Troop(game.stats.rookie, 1, 520, 300);
  amelie.stunned = false;
  amelie.ac = 20;
  target.stunned = false;
  target.addEffect({ id: 'invalid-test-pen', type: 'test', penetrationEffectivenessMultiplier: Number.NaN });
  game.board.addTroop(amelie);
  game.board.addTroop(target);

  const damage = game.attack(amelie, target);

  assert.ok(Number.isFinite(damage));
  assert.ok(target.hp < target.maxHp);
  assert.ok(target.psychologicalMeters.opprobrium.amount > 0);
});

test('Amélie can cast Taille through an obstructed route and her dash stops at terrain', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('amelie', await loadHeroBehavior('amelie'));
  game.players[0].ap = 1000;
  const amelie = new Troop(game.stats.amelie, 0, 500, 300);
  const target = new Troop(game.stats.rookie, 1, 550, 300);
  amelie.stunned = false;
  game.board.addTroop(amelie);
  game.board.addTroop(target);
  game.players[0].units.push(amelie);
  game.board.terrains.push({ type: 'rock', x: 530, y: 300, r: 12 });
  const card = new AbilityCard(game.abilities.amelie_taille);
  game.players[0].abilityHand.cards.push(card);

  assert.equal(game.cast(card, amelie, target.x, target.y, target), true, game.message);
  assert.equal(amelie.amelieCharge.reachedTarget, false);
  assert.ok(amelie.waypoints[0].x < 530);
  assert.equal(amelie.ignoreUnitCollisions, true);
  assert.equal(amelie.ignoreObstaclesDuringDash, false);

  game.heroBehaviors.get('amelie').abilities.amelie_taille.onDashComplete(game, amelie);
  assert.equal(target.hp, target.maxHp);
  assert.equal(amelie.amelieCharge, null);
  assert.equal(amelie.ignoreUnitCollisions, false);
});

test('Amélie dash passes through non-target units without moving or damaging them', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('amelie', await loadHeroBehavior('amelie'));
  game.players[0].ap = 1000;
  const amelie = new Troop(game.stats.amelie, 0, 500, 300);
  const bystander = new Troop(game.stats.rookie, 0, 520, 300);
  const target = new Troop(game.stats.rookie, 1, 560, 300);
  amelie.stunned = false;
  for (const unit of [amelie, bystander, target]) game.board.addTroop(unit);
  game.players[0].units.push(amelie);
  const card = new AbilityCard(game.abilities.amelie_taille);
  game.players[0].abilityHand.cards.push(card);

  assert.equal(game.cast(card, amelie, target.x, target.y, target), true, game.message);
  assert.equal(amelie.ignoreUnitCollisions, true);
  const bystanderPosition = { x: bystander.x, y: bystander.y };
  const movementStarts = new Map(game.board.troops.map((unit) => [unit, { x: unit.x, y: unit.y }]));
  amelie.updateMovement(100);
  game.resolveMovementCollisions(new Set([amelie]), movementStarts);

  assert.ok(amelie.x > bystander.x, 'Amélie crosses the bystander on her way to the target');
  assert.deepEqual({ x: bystander.x, y: bystander.y }, bystanderPosition);
  assert.equal(bystander.hp, bystander.maxHp);
  assert.equal(target.hp, target.maxHp, 'the ability resolves its hit only on dash completion');
});

test('Amélie knockback stops at fixed terrain and follows the clipped displacement', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('amelie', await loadHeroBehavior('amelie'));
  const amelie = new Troop(game.stats.amelie, 0, 522, 300);
  const target = new Troop(game.stats.rookie, 1, 550, 300);
  amelie.stunned = false;
  game.board.addTroop(amelie);
  game.board.addTroop(target);
  game.board.terrains.push({ type: 'rock', x: 590, y: 300, r: 10 });
  amelie.amelieCharge = {
    abilityId: 'amelie_taille', targetId: target.id, multiplier: 1, actionId: 'test-charge', reachedTarget: true,
  };

  game.heroBehaviors.get('amelie').abilities.amelie_taille.onDashComplete(game, amelie);

  assert.ok(target.knockbackWaypoints?.length);
  assert.ok(target.knockbackWaypoints[0].x < 566.1);
  assert.deepEqual(amelie.waypoints, target.knockbackWaypoints);
  assert.equal(amelie.ignoreUnitCollisions, false, 'Amélie is physical again after contacting her target');
});

test('Amélie follow-through and target knockback resolve against units behind the target', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('amelie', await loadHeroBehavior('amelie'));
  const amelie = new Troop(game.stats.amelie, 0, 522, 300);
  const target = new Troop(game.stats.rookie, 1, 550, 300);
  const blocker = new Troop(game.stats.rookie, 1, 580, 300);
  amelie.stunned = false;
  for (const unit of [amelie, target, blocker]) game.board.addTroop(unit);
  amelie.amelieCharge = {
    abilityId: 'amelie_taille', targetId: target.id, multiplier: 2, actionId: 'test-charge', reachedTarget: true,
  };

  game.heroBehaviors.get('amelie').abilities.amelie_taille.onDashComplete(game, amelie);
  const intendedKnockbackX = target.knockbackWaypoints[0].x;
  const startPositions = new Map(game.board.troops.map((unit) => [unit, { x: unit.x, y: unit.y }]));
  target.updateMovement(100);
  amelie.updateMovement(100);
  game.resolveMovementCollisions(new Set([target, amelie]), startPositions);

  assert.ok(target.x < intendedKnockbackX, 'the blocker reduces the target displacement');
  assert.ok(blocker.x > startPositions.get(blocker).x, 'the collision solver resolves the contact physically');
  assert.equal(amelie.ignoreUnitCollisions, false);
});
