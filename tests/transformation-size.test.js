import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';

test('Susan transformation repositions her when the increased radius intersects terrain', async () => {
  const game = new Game();
  game.phase = 'battle';
  const behavior = await loadHeroBehavior('susan');
  game.heroBehaviors.set('susan', behavior);
  const susan = new Troop(game.stats.susan, 0, 500, 300);
  game.board.addTroop(susan);
  game.board.terrains.push({ type: 'rock', x: 526, y: 300, r: 10 });
  const originalPosition = { x: susan.x, y: susan.y };
  const ability = game.abilities.susan_gene_awaken;

  behavior.abilities.susan_gene_awaken.castAbility(game, susan, ability, {});

  assert.equal(susan.size, ability.sizeMultiplier);
  assert.notDeepEqual({ x: susan.x, y: susan.y }, originalPosition);
  assert.equal(game.isBlockedByTerrain(
    susan.x, susan.y, susan.collisionRadius, susan.stats.movementType || 'ground', susan,
  ), false);
});
