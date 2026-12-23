import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { AbilityCard } from '../resources/cards/ability_card.js';
import createAliceBehavior from '../heroes/alice/main.js';
import gauntletBehavior from '../heroes/alice/abilities/alice_gauntlet.js';

function makeGame() {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('alice', createAliceBehavior());
  const alice = new Troop(game.stats.alice, 0, 400, 260);
  const enemy = new Troop(game.stats.rookie, 1, 485, 260);
  alice.stunned = false;
  enemy.stunned = false;
  game.board.addTroop(alice);
  game.board.addTroop(enemy);
  game.players[0].units.push(alice);
  game.players[1].units.push(enemy);
  return { game, alice, enemy };
}

test('Alice Gauntlet grants a protected bubble, then a free directional recast that resolves after its animation', () => {
  const { game, alice, enemy } = makeGame();
  const data = game.abilities.alice_gauntlet;
  const initialCard = new AbilityCard(data);
  game.players[0].abilityHand.cards.push(initialCard);
  game.players[0].ap = 1000;
  const initialAp = game.players[0].ap;
  const initialAc = alice.ac;

  assert.equal(game.cast(initialCard, alice, alice.x, alice.y), true);
  const bubble = alice.effects.find((effect) => effect.type === 'alice-gauntlet');
  assert.ok(bubble);
  assert.equal(bubble.visual.type, 'energy-bubble');
  assert.equal(game.players[0].ap, initialAp - data.apCost);
  assert.equal(alice.ac, initialAc - data.acCost);

  gauntletBehavior.onEffectExpired(game, alice, alice, bubble);
  const recastCard = game.players[0].abilityHand.cards.find((card) => card.temporaryAction);
  assert.ok(recastCard);
  assert.equal(recastCard.targetingOverride, 'direction');
  assert.equal(recastCard.apCost, 0);
  assert.equal(recastCard.expiresAtTurn, game.turns.turnNumber + 2);

  const apBeforeRecast = game.players[0].ap;
  const acBeforeRecast = alice.ac;
  assert.equal(game.cast(recastCard, alice, enemy.x, enemy.y), true);
  assert.equal(game.players[0].ap, apBeforeRecast);
  assert.equal(alice.ac, acBeforeRecast);
  const wave = game.board.projectiles.find((projectile) => projectile.isAliceEnergyWave);
  assert.ok(wave);
  assert.equal(enemy.hp, enemy.maxHp);

  gauntletBehavior.onProjectileFrame(game, alice, wave, data.animationDurationSeconds);
  assert.ok(enemy.hp < enemy.maxHp);
  assert.ok(enemy.effects.some((effect) => effect.type === 'silence' && effect.remainingTurns === data.silenceDuration));
  assert.equal(game.board.projectiles.includes(wave), false);
});
