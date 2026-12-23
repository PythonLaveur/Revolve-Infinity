import test from 'node:test';
import assert from 'node:assert/strict';
import { findPath } from '../core/movement/pathfinding.js';

test('path smoothing falls back to the A-star route instead of reporting no path', () => {
  const unit = {
    id: 'macron-test',
    stats: { name: 'Macron', movementType: 'ground' },
    x: 33.2,
    y: 33.7,
    collisionRadius: 10,
    sightRange: 30,
    attackRangeAgainst: () => 20,
    attackDistanceFrom: (target, position) => Math.hypot(target.x - position.x, target.y - position.y),
    shouldSeekPreferredAttackPosition: () => false,
  };
  const target = { id: 'outer-turret', type: 'turret', x: 200, y: 200, collisionRadius: 10, hp: 300 };
  const diagnostics = [];
  let firstSegmentRejected = false;
  let smoothingStarted = false;
  let gridCostCalls = 0;
  const game = {
    board: { width: 240, height: 240, troops: [unit], turrets: [], towers: [] },
    isBlockedByTerrain: () => false,
    isPathSegmentClear: () => {
      if (!firstSegmentRejected) {
        firstSegmentRejected = true;
        return false;
      }
      return !smoothingStarted;
    },
    movementCostForSegment: (_unit, from, to) => {
      const allPointsOnGrid = from.x % 8 === 0 && from.y % 8 === 0 && to.x % 8 === 0 && to.y % 8 === 0;
      if (allPointsOnGrid) gridCostCalls += 1;
      else if (gridCostCalls > 0)
        smoothingStarted = true;
      return Math.hypot(to.x - from.x, to.y - from.y);
    },
    recordMovementDiagnostic: (type, _unit, details) => diagnostics.push({ type, ...details }),
  };

  const path = findPath(game, unit, target, false, Infinity, 8);

  assert.ok(path.length > 1, `keeps the validated grid route after smoothing rejects its segments: ${JSON.stringify({ path, diagnostics })}`);
  assert.deepEqual(path[0], { x: unit.x, y: unit.y });
  assert.ok(diagnostics.some((entry) => entry.reason === 'smoothing-fallback-original-path'));
});
