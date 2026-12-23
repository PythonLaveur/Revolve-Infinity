import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { AbilityCard } from '../resources/cards/ability_card.js';
import createHugoBehavior from '../heroes/hugo/main.js';
import { GAME_PARAMS } from '../stats/constants/index.js';

test('Smoke Grenade cast creates its projectile using the shared projectile speed', () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('hugo', createHugoBehavior());
  game.players[0].ap = 500;
  const hugo = new Troop(game.stats.hugo, 0, 500, 300);
  hugo.stunned = false;
  game.board.addTroop(hugo);
  game.players[0].units.push(hugo);
  const card = new AbilityCard(game.abilities.smoke_grenade);
  game.players[0].abilityHand.cards.push(card);

  assert.equal(game.cast(card, hugo, 600, 300), true);
  assert.equal(game.board.projectiles.length, 1);
  assert.equal(game.board.projectiles[0].speed, GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond);
  assert.deepEqual(game.board.projectiles[0].targetPoint, { x: 600, y: 300 });
});
