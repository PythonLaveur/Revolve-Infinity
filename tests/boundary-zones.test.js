import test from 'node:test';
import assert from 'node:assert/strict';
import { boundaryZoneRestrictingTarget } from '../map/boundary_zones.js';
import { moveAutomatically } from '../core/movement/pathfinding.js';

const arena = {
  id: 'macron-arena',
  shape: 'hex',
  x: 500,
  y: 300,
  radius: 80,
  active: true,
  participantIds: ['macron'],
};

test('a participant is not sent toward an unreachable target outside its arena', () => {
  const macron = { id: 'macron', x: 500, y: 300, collisionRadius: 14 };
  const turret = { x: 300, y: 300 };

  assert.equal(boundaryZoneRestrictingTarget({ boundaryZones: [arena] }, macron, turret, 100), arena);
});

test('a participant can still path to a target reachable from inside its arena', () => {
  const macron = { id: 'macron', x: 500, y: 300, collisionRadius: 14 };
  const nearbyTarget = { x: 590, y: 300 };

  assert.equal(boundaryZoneRestrictingTarget({ boundaryZones: [arena] }, macron, nearbyTarget, 100), null);
});

test('non-participants are not constrained by a participant-only target check', () => {
  const ally = { id: 'ally', x: 500, y: 300, collisionRadius: 14 };
  const turret = { x: 300, y: 300 };

  assert.equal(boundaryZoneRestrictingTarget({ boundaryZones: [arena] }, ally, turret, 100), null);
});

test('automatic movement records arena restraint without reporting a pathfinding hard block', () => {
  const macron = { id: 'macron', x: 500, y: 300, collisionRadius: 14, sightRange: 168, attackRange: 98, stats: { name: 'Macron' } };
  const turret = { x: 100, y: 300, hp: 100, layer: 'outer' };
  const diagnostics = [];
  const game = {
    board: { boundaryZones: [arena] },
    recordMovementDiagnostic: (type, unit, details) => diagnostics.push({ type, unit, details }),
  };

  assert.deepEqual(moveAutomatically(game, macron, turret, false, []), []);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].type, 'movement-restrained-by-boundary-zone');
});
