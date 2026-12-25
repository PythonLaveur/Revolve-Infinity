import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { ABILITIES as MINATO_ABILITIES, HERO_STATS } from '../stats/heroes/minato/index.js';
import { AbilityCard } from '../resources/cards/ability_card.js';

test('Minato replaces both old placeholders with three independently registered abilities', async () => {
  const game = new Game();
  assert.ok(game.stats.minato);
  assert.equal(game.stats.ranger, undefined);
  assert.deepEqual(MINATO_ABILITIES.map((ability) => ability.troop), ['minato', 'minato', 'minato']);
  assert.deepEqual(MINATO_ABILITIES.map((ability) => ability.id), [
    'minato_dur_a_cuire', 'minato_promesse_des_flots', 'minato_ride_my_wave',
  ]);
  const behavior = await loadHeroBehavior('minato');
  assert.equal(behavior.heroId, 'minato');
  assert.equal(Object.keys(behavior.abilities).length, 3);
  assert.equal(HERO_STATS.preferredTargetTag, 'building');
  assert.equal(HERO_STATS.buildingDamageModifier, 1.5);
});

test('SHAAARK SURFEEER triggers once per deployment on first river proximity', async () => {
  const game = new Game();
  const minato = new Troop(game.stats.minato, 0, game.board.river.x - 100, 300);
  game.board.addTroop(minato);
  game.heroBehaviors.set('minato', await loadHeroBehavior('minato'));
  game.applyHeroHook(minato, 'onDeployed');
  game.applyHeroHook(minato, 'onPostMovementFrame');
  assert.equal(minato.effects.some((effect) => effect.sourceActionType === 'minato_passive'), false);
  minato.x = game.board.river.x - 60;
  game.applyHeroHook(minato, 'onPostMovementFrame');
  game.applyHeroHook(minato, 'onPostMovementFrame');
  assert.equal(minato.effects.filter((effect) => effect.sourceActionType === 'minato_passive').length, 1);
});

test('Dur à cuire halves ranged and aerial damage through the shared damage modifier hook', async () => {
  const game = new Game();
  const minato = new Troop(game.stats.minato, 0, 500, 300);
  const attacker = new Troop(game.stats.minoa, 1, 550, 300);
  game.board.addTroop(minato);
  game.board.addTroop(attacker);
  game.heroBehaviors.set('minato', await loadHeroBehavior('minato'));
  minato.addEffect({ id: 'minato_dur_a_cuire-test', type: 'defense',
    rangedDamageTakenMultiplier: 0.5, airDamageTakenMultiplier: 0.5,
    sourceActionType: 'minato_dur_a_cuire', remainingTurns: 2 });
  const result = game.modifyIncomingDamage(minato, 100, attacker, { ranged: true });
  assert.equal(result.amount, 50);
});

test('Promesse des flots letter shields the allied hero it crosses and creates a recast card', async () => {
  const game = new Game();
  game.phase = 'battle';
  const minato = new Troop(game.stats.minato, 0, 400, 300);
  const ally = new Troop(game.stats.rookie, 0, 500, 300);
  minato.stunned = false;
  ally.stunned = false;
  game.board.addTroop(minato);
  game.board.addTroop(ally);
  game.players[0].units.push(minato, ally);
  game.players[0].ap = 1000;
  game.heroBehaviors.set('minato', await loadHeroBehavior('minato'));
  const card = new AbilityCard(MINATO_ABILITIES[1]);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, minato, 600, 300), true);
  assert.equal(game.board.projectiles.length, 1);
  const handler = game.heroBehaviors.get('minato').abilities.minato_promesse_des_flots;
  handler.onProjectileFrame(game, minato, game.board.projectiles[0], 0.8);
  assert.ok(ally.effects.some((effect) => effect.sourceActionType === 'minato_promesse_des_flots'));
  const recast = game.players[0].abilityHand.cards.find((item) => item.minatoRecast && item.minatoRecipientId === ally.id);
  assert.ok(recast);
  assert.equal(game.cast(recast, ally, 600, 300), true);
  assert.equal(minato.minatoActiveDuck?.minatoDuck, true);
  assert.equal(minato.minatoActiveDuck?.stats.mass, 0.1);
});

test('Ride my wave uses two targeting clicks and resolves the travelling hit through shared damage', async () => {
  const game = new Game();
  game.phase = 'battle';
  const river = game.board.river;
  const minato = new Troop(game.stats.minato, 0, river.x - 50, 300);
  const enemy = new Troop(game.stats.rookie, 1, river.x + river.w / 2 + 30, 300);
  minato.stunned = false;
  game.board.addTroop(minato);
  game.board.addTroop(enemy);
  game.players[0].ap = 1000;
  game.heroBehaviors.set('minato', await loadHeroBehavior('minato'));
  const card = new AbilityCard(MINATO_ABILITIES[2]);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(MINATO_ABILITIES[2].preview.kind, 'river-wave');
  const startX = river.x + river.w / 2;
  assert.equal(game.cast(card, minato, startX, 300), true);
  assert.ok(game.targetingContinuation);
  assert.equal(game.cast(card, minato, startX + 100, 300), true);
  assert.equal(game.board.minatoWaves.length, 1);
  const initialHp = enemy.hp;
  const waveHandler = game.heroBehaviors.get('minato').abilities.minato_ride_my_wave;
  const wave = game.board.minatoWaves[0];
  const startWaveX = wave.x;
  waveHandler.onTurnEnd(game, minato);
  const waveZone = game.board.visualZones.find((zone) => zone.minatoWaveId === wave.id);
  assert.equal(waveZone.x, startWaveX, 'the sprite begins at the previous wave position');
  assert.ok(wave.x > startWaveX, 'the gameplay wave advances to its next position');
  waveHandler.onFrameUpdate(game, minato, 0, MINATO_ABILITIES[2].advanceAnimationDurationSeconds / 2);
  assert.ok(waveZone.x > startWaveX && waveZone.x < wave.x, 'the rendered wave travels smoothly between turns');
  assert.ok(game.board.attackAnimations.some((animation) => animation.kind === 'minato-wave-spray'));
  assert.ok(enemy.hp < initialHp);
});
