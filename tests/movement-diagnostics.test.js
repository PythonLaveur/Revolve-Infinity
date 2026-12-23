import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';

test('movement diagnostics include a usable turn and unit snapshot', () => {
  const game = Object.create(Game.prototype);
  game.movementDiagnostics = [];
  game.turns = { turnNumber: 23, currentTeam: 1 };
  game.board = {
    width: 1200,
    height: 600,
    troops: [{ hp: 100 }, { hp: 0 }],
    turrets: [{ hp: 300 }],
    towers: [{ hp: 700 }],
    centralHazard: { phase: 'warning' },
    boundaryZones: [{ id: 'test-zone', shape: 'hex', x: 600, y: 300, radius: 80, active: true, participantIds: ['unit-macron'] }],
  };
  const focus = { id: 'unit-target', stats: { name: 'Target' }, team: 0, x: 900, y: 300, hp: 60 };
  const unit = {
    id: 'unit-macron',
    stats: { name: 'Macron', movement: 56, movementType: 'ground', mass: 1 },
    team: 1,
    x: 700,
    y: 300,
    hp: 120,
    maxHp: 150,
    collisionRadius: 14,
    movementRemaining: 42,
    availableMovement: 42,
    movementSpeedMultiplier: 1,
    attackRange: 98,
    sightRange: 168,
    ac: 17,
    stunned: false,
    focus,
    effects: [{ type: 'slow', turnsRemaining: 2, stacks: 1 }],
    waypoints: [{ x: 740, y: 300 }],
    isMoving: () => true,
  };

  game.recordMovementDiagnostic('no-path', unit, { target: 'outer turret' });
  const [entry] = game.movementDiagnostics;

  assert.equal(entry.turn, 23);
  assert.equal(entry.activeTeam, 1);
  assert.deepEqual(entry.movementState.position, { x: 700, y: 300 });
  assert.equal(entry.movementState.focus.name, 'Target');
  assert.equal(entry.movementState.availableMovement, 42);
  assert.equal(entry.movementState.effects[0].type, 'slow');
  assert.equal(entry.boardState.activeBoundaryZones[0].unitIsParticipant, true);
});
