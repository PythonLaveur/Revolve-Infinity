import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { addEnergy } from '../heroes/hugo/passive.js';

test('Hugo uses his passive threshold to convert 50 energy into a grass patch', () => {
  const game = new Game();
  game.phase = 'battle';
  const hugo = new Troop(game.stats.hugo, 0, 420, 250);
  game.board.addTroop(hugo);
  hugo.energy = 49;

  addEnergy(game, hugo, 1);

  assert.equal(hugo.energy, 0);
  assert.equal(game.board.grassPatches.filter((patch) => patch.owner === hugo).length, 1);
});
