import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { TROOPS } from '../stats/troops.js';
import { loadHeroBehavior } from '../heroes/registry.js';

test('end-turn cycle attacks again after movement changes unit positions, then stops without progress', () => {
  const game = Object.create(Game.prototype);
  const unit = {
    hp: 100,
    x: 0,
    y: 0,
    stats: { isBuilding: false },
    stunned: false,
    burrowed: false,
    availableMovement: 10,
  };
  const ending = { team: 0, units: [unit] };
  let attacks = 0;
  let movementCalls = 0;
  game.winner = null;
  game.endTurnResolution = { ending, autoAttacks: [], iterations: 0 };
  game.autoAttack = () => { attacks += 1; return [`attack-${attacks}`]; };
  game.executeBeginningMovement = (_player, { onComplete }) => {
    movementCalls += 1;
    if (movementCalls === 1) unit.x += 1;
    onComplete();
  };
  game.finishEndTurn = (player) => { game.finishedFor = player; };
  game.resolveEndTurnCombatCycle();
  assert.equal(attacks, 2);
  assert.equal(movementCalls, 2);
  assert.equal(game.finishedFor, ending);
});

test('every hero in the stat catalog has a loadable behavior composition root', async () => {
  assert.ok(TROOPS.length >= 18);
  const behaviors = await Promise.all(TROOPS.map((hero) => loadHeroBehavior(hero.id)));
  assert.equal(behaviors.length, TROOPS.length);
  for (const [index, behavior] of behaviors.entries()) {
    assert.equal(typeof behavior, 'object');
    assert.equal(behavior.heroId, TROOPS[index].id);
    assert.equal(typeof behavior.abilities, 'object');
  }
});
