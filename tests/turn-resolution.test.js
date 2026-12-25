import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { TROOPS } from '../stats/troops.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';

globalThis.Image ||= class ImageStub { src = ''; };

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

test('next team transition waits for attack visuals and finite projectiles, but not turn-persistent projectiles', () => {
  const game = Object.create(Game.prototype);
  const state = { awaitingAnimations: true, ending: { team: 0 }, autoAttacks: [], iterations: 1 };
  game.winner = null;
  game.endTurnResolution = state;
  game.board = {
    attackAnimations: [{}],
    impacts: [],
    projectiles: [{ persistsAcrossTurns: true }],
  };
  let transitions = 0;
  game.advanceToNextTurn = () => { transitions += 1; };

  assert.equal(game.completeEndTurnAfterAnimations(), false);
  assert.equal(transitions, 0);
  game.board.attackAnimations = [];
  game.board.projectiles.push({});
  assert.equal(game.completeEndTurnAfterAnimations(), false);
  assert.equal(transitions, 0);
  game.board.projectiles.pop();
  game.board.impacts.push({ remainingSeconds: 0.1 });
  assert.equal(game.completeEndTurnAfterAnimations(), false);
  assert.equal(transitions, 0);
  game.board.impacts = [];
  assert.equal(game.completeEndTurnAfterAnimations(), true);
  assert.equal(transitions, 1);
});

test('game remains input-locked while end-turn animations are pending', () => {
  const game = new Game();
  game.endTurnResolution = { awaitingAnimations: true };
  assert.equal(game.isMoving(), true);
});

test('turn AC gain is deferred until after movement and prorated by voluntary movement before focus', () => {
  const game = Object.create(Game.prototype);
  game.board = { turrets: [], towers: [] };
  const target = { hp: 100, team: 1 };
  game.targetsFor = () => [target];
  const unit = new Troop({
    id: 'test-ac-unit', name: 'AC unit', hp: 100, movement: 100, size: 1, mass: 1,
    initialAC: 10, acPerTurn: 10, attackRange: 100, sight: 150, attackTypes: ['ground'], attackStyle: 'melee',
  }, 0, 100, 100);
  unit.stunned = false;
  unit.validateFocus = () => {};
  unit.focus = target;
  unit.ac = 10;
  unit.reset([target]);
  assert.equal(unit.ac, 10, 'reset does not grant AC before automatic movement');
  assert.equal(unit.turnACMovementBudget, 100);

  unit.turnACFocusSpendBefore = 30;
  game.gainTurnAC({ team: 0, units: [unit] });
  assert.equal(unit.ac, 17, '70% of the turn gain remains after spending 30% of voluntary budget before focus');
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
