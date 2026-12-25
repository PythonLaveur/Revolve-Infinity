import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { moveAutomatically } from '../core/movement/pathfinding.js';

const stats = (overrides = {}) => ({
  id: 'test-unit', name: 'Test unit', attackStyle: 'melee', movementType: 'ground',
  attackTypes: ['ground'], hp: 100, atk: 10, apt: 10, force: 10, mass: 10,
  armor: 0, magicResist: 0, movement: 100, range: 20, sight: 100,
  attackCost: 10, initialAC: 10, acPerTurn: 10, size: 1,
  basicAttack: { damageType: 'physical', scaling: { atk: 1 } },
  ...overrides,
});

test('ground routes use the arena bridges to cross the river; air ignores it', () => {
  const game = new Game();
  const { width, height } = game.board;
  const riverCenterX = game.board.river.x + game.board.river.w / 2;
  const unit = new Troop(stats(), 0, 100, height / 2);
  const air = new Troop(stats({ movementType: 'air' }), 0, 100, height / 2);
  const riverCrossingY = height / 2 - 60;
  assert.equal(game.isBlockedByTerrain(riverCenterX, riverCrossingY, unit.collisionRadius, 'ground', unit), true);
  const bridge = game.board.bridges[0];
  const bridgeCenterY = bridge.y + bridge.h / 2;
  assert.equal(game.isBlockedByTerrain(riverCenterX, bridgeCenterY, unit.collisionRadius, 'ground', unit), false);
  assert.equal(game.isBlockedByTerrain(riverCenterX, riverCrossingY, air.collisionRadius, 'air', air), false);
  assert.equal(game.isPathSegmentClear({ x: 650, y: bridgeCenterY }, { x: 860, y: bridgeCenterY }, unit), true);
  assert.equal(game.isPathSegmentClear({ x: 650, y: riverCrossingY }, { x: 860, y: riverCrossingY }, unit), false);
});

test('path segments ignore mobile troops but remain blocked by fixed troop buildings', () => {
  const game = new Game();
  const mover = new Troop(stats(), 0, 200, 300);
  const otherTroop = new Troop(stats(), 1, 300, 300);
  game.board.addTroop(otherTroop);
  assert.equal(game.isPathSegmentClear({ x: 200, y: 300 }, { x: 400, y: 300 }, mover), true);
  const building = new Troop(stats({ id: 'wall', isBuilding: true }), 1, 300, 300);
  game.board.addTroop(building);
  assert.equal(game.isPathSegmentClear({ x: 200, y: 300 }, { x: 400, y: 300 }, mover), false);
});

test('being inside a structure approach range is not reported as a pathfinding failure', () => {
  const game = new Game();
  const macron = new Troop(game.stats.macron, 0, 817.43, 475.29);
  macron.stunned = false;
  macron.movementBlockStatus = { type: 'no-path', source: 'pathfinding' };
  game.board.addTroop(macron);
  game.players[macron.team].units.push(macron);
  const turret = game.board.turrets.find((candidate) =>
    candidate.team === 1 && candidate.layer === 'outer' && candidate.y === 462);

  const waypoints = moveAutomatically(game, macron, turret, false, [], performance.now() + 5000);

  assert.deepEqual(waypoints, []);
  assert.equal(macron.movementBlockStatus, undefined);
  assert.equal(game.movementDiagnostics.some((entry) => entry.type === 'no-path'), false);
});

test('vortex evacuation outranks movement budget, then greater movement and enemy-side proximity', () => {
  const game = Object.create(Game.prototype);
  const width = 1000;
  const makeUnit = (id, team, x, movement, isAir = false) => ({
    id, team, x, y: id === 'evacuating' ? 500 : 0, hp: 100, availableMovement: movement,
    stats: { movementType: isAir ? 'air' : 'ground' },
  });
  const evacuating = makeUnit('evacuating', 0, 500, 10);
  const highMovementFar = makeUnit('high-far', 0, 200, 80);
  const highMovementNear = makeUnit('high-near', 0, 900, 80);
  const lowerMovement = makeUnit('lower', 0, 700, 70);
  const airOnIsland = makeUnit('air', 0, 500, 100, true);
  game.board = {
    width,
    centralHazard: { phase: 'warning' },
    troops: [],
  };
  game.isAirUnit = (unit) => unit.stats.movementType === 'air';
  game.isOnCentralPassage = (x, y) => x === 500 && y === 500;
  game.startNextBeginningMovement = () => {};
  game.executeBeginningMovement({ units: [highMovementFar, highMovementNear, lowerMovement, airOnIsland, evacuating] });
  assert.deepEqual(game.beginningMovementQueue.map(({ unit }) => unit.id), [
    'evacuating', 'air', 'high-near', 'high-far', 'lower',
  ]);
});
