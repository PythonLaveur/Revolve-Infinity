import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { onBasicAttack as applyAmeliePassiveAttack } from '../heroes/amelie/passive.js';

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
