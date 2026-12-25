import { collisionContact, distanceToCollisionCapsule, RADIUS_PER_SIZE, isImmobileBuilding } from '../../combat/units/stats.js';
import { solveCrowdDisplacements } from './crowd_solver.js';
import { clearMovementBlockStatus, setMovementBlockStatus } from './block_status.js';
import { unitsShareCollisionPlane } from '../../combat/units/movement_mode.js';
import { boundaryZoneRestrictingTarget } from '../../map/boundary_zones.js';
import { isDestructibleObstacle, obstacleBlocksMovementForUnit } from '../../combat/units/obstacle_rules.js';

const monotonicNow = () => globalThis.performance?.now?.() ?? Date.now();
export function findPath(game, unit, target, stopWithinAttackRange = false, deadline = Infinity, gridStep = 20, pathOptions = {}) {

    if (!target) return [];
    const startedAt = monotonicNow();
    const fineStep = Math.max(8, Math.min(12, Math.round(unit.collisionRadius * 0.35)));
    const adaptiveStep = Math.max(12, Math.min(20, Math.round(unit.collisionRadius * 0.6)));
    const step = gridStep === 20 ? adaptiveStep : gridStep,
      cols = Math.ceil(game.board.width / step),
      rows = Math.ceil(game.board.height / step);
    const stageDeadline = deadline === Infinity || step <= fineStep
      ? deadline
      : startedAt + (deadline - startedAt) * 0.45;
    const timedOut = () => stageDeadline !== Infinity && monotonicNow() >= stageDeadline;
    let passableCount = 0;
    let expandedCount = 0;
    let approachDistance = null;
    let movementType = unit.stats.movementType || 'ground';
    const targetName = target.stats?.name || target.name || target.type || (target.layer ? `${target.layer} turret` : 'arena structure');
    const nearbyObstacles = () => [
      ...game.board.turrets,
      ...game.board.towers,
      ...game.board.troops.filter((troop) => isImmobileBuilding(troop) && troop.hp > 0),
    ].map((obstacle) => ({
      name: obstacle.stats?.name || obstacle.name || obstacle.type || (obstacle.layer ? `${obstacle.layer} turret` : 'building'),
      kind: obstacle.layer ? 'turret' : obstacle.type === 'base' ? 'tower' : 'fixed-building',
      id: obstacle.id ?? null,
      x: Number(obstacle.x.toFixed(2)),
      y: Number(obstacle.y.toFixed(2)),
      distance: Math.round(Math.hypot(unit.x - obstacle.x, unit.y - obstacle.y)),
      radius: Number((obstacle.radius || obstacle.collisionRadius || 0).toFixed(2)),
      clearance: Number((Math.hypot(unit.x - obstacle.x, unit.y - obstacle.y) - unit.collisionRadius - (obstacle.radius || obstacle.collisionRadius || 0)).toFixed(2)),
      hp: Number.isFinite(obstacle.hp) ? Number(obstacle.hp.toFixed(2)) : null,
    })).sort((a, b) => a.clearance - b.clearance).slice(0, 6);
    const nearbyTroops = () => game.board.troops
      .filter((other) => other !== unit && other.hp > 0 && !other.burrowed)
      .map((other) => ({
        id: other.id,
        name: other.stats?.name || other.stats?.id || other.name || 'unit',
        team: other.team ?? null,
        x: Number(other.x.toFixed(2)),
        y: Number(other.y.toFixed(2)),
        radius: Number((other.collisionRadius || 0).toFixed(2)),
        distance: Number(Math.hypot(unit.x - other.x, unit.y - other.y).toFixed(2)),
        clearance: Number((Math.hypot(unit.x - other.x, unit.y - other.y) - unit.collisionRadius - (other.collisionRadius || 0)).toFixed(2)),
        ignoredDuringPathSearch: true,
      }))
      .sort((a, b) => a.clearance - b.clearance)
      .slice(0, 8);
    const recordStage = (reason) => game.recordMovementDiagnostic?.('pathfinding-detail', unit, {
      reason,
      target: targetName,
      targetId: target.id ?? null,
      targetKind: target.layer ? 'turret' : target.type || (target.stats?.isBuilding ? 'building' : 'unit'),
      targetX: Math.round(target.x),
      targetY: Math.round(target.y),
      targetHp: Number.isFinite(target.hp) ? Number(target.hp.toFixed(2)) : null,
      distanceToTarget: Number(Math.hypot(unit.x - target.x, unit.y - target.y).toFixed(2)),
      approachDistance: Number.isFinite(approachDistance) ? Number(approachDistance.toFixed(2)) : null,
      stopWithinAttackRange,
      movementBudget: Number.isFinite(unit.availableMovement) ? Number(unit.availableMovement.toFixed(2)) : null,
      positionX: Math.round(unit.x),
      positionY: Math.round(unit.y),
      unitRadius: Math.round(unit.collisionRadius),
      gridStep: step,
      gridColumns: cols,
      gridRows: rows,
      passableCells: passableCount,
      exploredCells: expandedCount,
      elapsedMs: Math.round(monotonicNow() - startedAt),
      deadlineRemainingMs: deadline === Infinity ? null : Math.max(0, Math.round(deadline - monotonicNow())),
      nearestObstacles: nearbyObstacles(),
      nearestTroops: nearbyTroops(),
      terrainContext: {
        movementType,
        river: game.board.river ? { ...game.board.river } : null,
        bridges: (game.board.bridges || []).map(({ x, y, w, h }) => ({ x, y, w, h })),
        centralHazardPhase: game.board.centralHazard?.phase ?? null,
      },
    });
    const retryAtFineResolution = (reason = 'stage-timeout') => {
      recordStage(reason);
      return step > fineStep ? findPath(game, unit, target, stopWithinAttackRange, deadline, fineStep, pathOptions) : [];
    };
    if (timedOut()) return retryAtFineResolution();
    const targetAttackRange = stopWithinAttackRange
      ? unit.attackRangeSearchMaximumAgainst(target)
      : unit.attackRangeAgainst(target);
    const preferAttackPosition = stopWithinAttackRange && unit.shouldSeekPreferredAttackPosition(target);
    const isCapsuleTarget = target.collisionShape?.type === 'capsule';
    const capsuleRadius = isCapsuleTarget ? target.collisionShape.width / 2 : 0;
    const structureRadius = target.type === 'base' || target.layer ? target.radius : 0;
    approachDistance = pathOptions.goalRadius ?? (isCapsuleTarget
      ? (stopWithinAttackRange ? targetAttackRange : unit.sightRange) + unit.collisionRadius
      : structureRadius > 0
      ? stopWithinAttackRange
        ? structureRadius + unit.collisionRadius + Math.max(2, targetAttackRange - 4)
        : Math.max(structureRadius + unit.collisionRadius + 2, structureRadius + unit.collisionRadius + unit.sightRange - 4)
      : stopWithinAttackRange
        ? targetAttackRange + unit.collisionRadius + (target.collisionRadius || RADIUS_PER_SIZE) - 1
        : Math.max(2, unit.sightRange + unit.collisionRadius + (target.collisionRadius || RADIUS_PER_SIZE) - 4));
    const targetDx = unit.x - target.x;
    const targetDy = unit.y - target.y;
    const targetDistance = isCapsuleTarget
      ? distanceToCollisionCapsule({ x: unit.x, y: unit.y }, target)
      : Math.hypot(targetDx, targetDy);
    const currentPosition = { x: unit.x, y: unit.y };
    const currentInAttackRange = unit.attackDistanceFrom(target, currentPosition) <=
      unit.attackRangeAgainst(target, currentPosition);
    if ((!stopWithinAttackRange && targetDistance <= approachDistance) ||
        (stopWithinAttackRange && currentInAttackRange &&
          (!preferAttackPosition || unit.isPreferredAttackPosition(target, currentPosition)))) return [];
    let directGoal;
    if (isCapsuleTarget) {
      const halfAxis = Math.max(0, (target.collisionShape.length - target.collisionShape.width) / 2);
      const axisDx = Math.cos(target.facing || 0) * halfAxis;
      const axisDy = Math.sin(target.facing || 0) * halfAxis;
      const start = { x: target.x - axisDx, y: target.y - axisDy };
      const end = { x: target.x + axisDx, y: target.y + axisDy };
      const axisX = end.x - start.x, axisY = end.y - start.y;
      const axisLengthSq = axisX * axisX + axisY * axisY;
      const projection = axisLengthSq > 0 ? Math.max(0, Math.min(1,
        ((unit.x - start.x) * axisX + (unit.y - start.y) * axisY) / axisLengthSq)) : 0;
      const closest = { x: start.x + axisX * projection, y: start.y + axisY * projection };
      const dx = unit.x - closest.x, dy = unit.y - closest.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const centerlineDistance = approachDistance + capsuleRadius - 1;
      directGoal = { x: closest.x + dx / length * centerlineDistance, y: closest.y + dy / length * centerlineDistance };
    } else {
      const goalDistance = Math.max(0, approachDistance - 1);
      directGoal = {
        x: target.x + targetDx / targetDistance * goalDistance,
        y: target.y + targetDy / targetDistance * goalDistance,
      };
    }
    const preferredAttackTolerance = Math.max(3, step * Math.SQRT2);
    const isAttackPosition = (position) => {
      if (!stopWithinAttackRange) return true;
      const attackDistance = unit.attackDistanceFrom(target, position);
      const attackRange = unit.attackRangeAgainst(target, position);
      return attackDistance <= attackRange &&
        (!preferAttackPosition || (unit.isPreferredAttackPosition(target, position) &&
          attackDistance >= attackRange - preferredAttackTolerance));
    };
    if (
      directGoal.x >= unit.collisionRadius && directGoal.x <= game.board.width - unit.collisionRadius &&
      directGoal.y >= unit.collisionRadius && directGoal.y <= game.board.height - unit.collisionRadius &&
      isAttackPosition(directGoal) &&
      game.movementCostForSegment(unit, unit, directGoal, true) <=
        Math.hypot(directGoal.x - unit.x, directGoal.y - unit.y) * 1.001 &&
      game.isPathSegmentClear({ x: unit.x, y: unit.y }, directGoal, unit, game.board.troops, pathOptions)
    ) return [{ x: unit.x, y: unit.y }, directGoal];
    const key = (x, y) => `${x},${y}`;
    // Dynamic units are pushed during physical movement. They must never turn
    // a valid terrain route into a false no-path result during planning.
    const ignoredTroops = game.board.troops;
    const roundedStart = {
      x: Math.max(0, Math.min(cols - 1, Math.round(unit.x / step))),
      y: Math.max(0, Math.min(rows - 1, Math.round(unit.y / step))),
    };
    const cellIndex = (x, y) => y * cols + x;
    const passable = new Uint8Array(cols * rows);
    movementType = unit.stats.movementType || 'ground';
    for (let y = 0; y < rows; y++) {
      if (timedOut()) return retryAtFineResolution();
      for (let x = 0; x < cols; x++) {
        const worldX = x * step;
        const worldY = y * step;
        if (
          worldX >= unit.collisionRadius && worldX <= game.board.width - unit.collisionRadius &&
          worldY >= unit.collisionRadius && worldY <= game.board.height - unit.collisionRadius &&
          !game.isBlockedByTerrain(worldX, worldY, unit.collisionRadius, movementType, unit, pathOptions)
        ) {
          const index = cellIndex(x, y);
          passable[index] = 1;
          passableCount += 1;
        }
      }
    }
    const segmentCache = new Map();
    const segmentClear = (from, to) => {
      const fromIndex = cellIndex(from.x / step, from.y / step);
      const toIndex = cellIndex(to.x / step, to.y / step);
      const cacheKey = fromIndex < toIndex ? `${fromIndex}:${toIndex}` : `${toIndex}:${fromIndex}`;
      if (!segmentCache.has(cacheKey))
        segmentCache.set(cacheKey, game.isPathSegmentClear(from, to, unit, ignoredTroops, pathOptions));
      return segmentCache.get(cacheKey);
    };
    // Rounding a legal position can put the grid start inside a tower/building
    // clearance radius. Never force that blocked cell open; attach the search
    // to the closest reachable passable cell instead.
    let start = null;
    const startCandidates = [];
    const maxStartRadius = Math.max(cols, rows);
    for (let radius = 0; radius <= maxStartRadius && !start; radius++) {
      startCandidates.length = 0;
      for (let y = Math.max(0, roundedStart.y - radius); y <= Math.min(rows - 1, roundedStart.y + radius); y++) {
        for (let x = Math.max(0, roundedStart.x - radius); x <= Math.min(cols - 1, roundedStart.x + radius); x++) {
          if (Math.max(Math.abs(x - roundedStart.x), Math.abs(y - roundedStart.y)) !== radius) continue;
          if (!passable[cellIndex(x, y)]) continue;
          const distance = Math.hypot(unit.x - x * step, unit.y - y * step);
          startCandidates.push({ x, y, distance });
        }
      }
      startCandidates.sort((a, b) => a.distance - b.distance);
      for (const candidate of startCandidates) {
        if (game.isPathSegmentClear(
          { x: unit.x, y: unit.y },
          { x: candidate.x * step, y: candidate.y * step },
          unit,
          ignoredTroops,
          pathOptions,
        )) {
          start = { x: candidate.x, y: candidate.y };
          break;
        }
      }
    }
    if (!start) {
      if (step > fineStep) {
        recordStage('no-reachable-grid-start-coarse');
        return findPath(game, unit, target, stopWithinAttackRange, deadline, fineStep, pathOptions);
      }
      recordStage('no-reachable-grid-start');
      return [];
    }
    const directions = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    const startKey = key(start.x, start.y);
    const cameFrom = new Map([[startKey, null]]);
    const gScore = new Map([[startKey, 0]]);
    const open = [];
    const push = (entry) => {
      open.push(entry);
      let index = open.length - 1;
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (open[parent].f <= entry.f) break;
        open[index] = open[parent];
        index = parent;
      }
      open[index] = entry;
    };
    const pop = () => {
      const first = open[0];
      const last = open.pop();
      if (open.length) {
        let index = 0;
        while (true) {
          const left = index * 2 + 1;
          const right = left + 1;
          if (left >= open.length) break;
          const child = right < open.length && open[right].f < open[left].f ? right : left;
          if (open[child].f >= last.f) break;
          open[index] = open[child];
          index = child;
        }
        open[index] = last;
      }
      return first;
    };
    const heuristic = (x, y) => {
      const distance = isCapsuleTarget
        ? distanceToCollisionCapsule({ x: x * step, y: y * step }, target)
        : Math.hypot(target.x - x * step, target.y - y * step);
      return Math.max(0, distance - approachDistance) / step;
    };
    push({ ...start, key: startKey, g: 0, f: heuristic(start.x, start.y) });
    let found = null;
    let fallbackPreferredPosition = null;
    let fallbackAttackPosition = null;
    while (open.length) {
      if (timedOut()) return retryAtFineResolution();
      const current = pop();
      expandedCount += 1;
      if (current.g !== gScore.get(current.key)) continue;
      const point = { x: current.x * step, y: current.y * step };
      const reachedGoal = (isCapsuleTarget
        ? distanceToCollisionCapsule({ x: current.x * step, y: current.y * step }, target)
        : Math.hypot(target.x - current.x * step, target.y - current.y * step)) <= approachDistance;
      if (reachedGoal && isAttackPosition(point)) {
        found = current;
        break;
      }
      if (reachedGoal && stopWithinAttackRange && preferAttackPosition &&
          unit.attackDistanceFrom(target, point) <= unit.attackRangeAgainst(target, point)) {
        if (unit.isPreferredAttackPosition(target, point)) {
          const currentDistance = unit.attackDistanceFrom(target, point);
          const fallbackDistance = fallbackPreferredPosition
            ? unit.attackDistanceFrom(target, { x: fallbackPreferredPosition.x * step, y: fallbackPreferredPosition.y * step })
            : -Infinity;
          if (currentDistance > fallbackDistance) fallbackPreferredPosition = current;
        } else if (!fallbackAttackPosition) {
          fallbackAttackPosition = current;
        }
      }
      for (const [dx, dy] of directions) {
        if (timedOut()) return retryAtFineResolution();
        const nx = current.x + dx,
          ny = current.y + dy,
          nextKey = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (!passable[cellIndex(nx, ny)]) continue;
        if (dx && dy &&
          (!passable[cellIndex(current.x + dx, current.y)] ||
            !passable[cellIndex(current.x, current.y + dy)])) continue;
        const wx = nx * step,
          wy = ny * step,
          currentPoint = { x: current.x * step, y: current.y * step },
          nextPoint = { x: wx, y: wy };
        if (!segmentClear(currentPoint, nextPoint)) continue;
      const nextG = current.g + game.movementCostForSegment(
        unit,
        currentPoint,
        nextPoint,
        true,
      );
        if (nextG >= (gScore.get(nextKey) ?? Infinity)) continue;
        gScore.set(nextKey, nextG);
        cameFrom.set(nextKey, current);
        push({ x: nx, y: ny, key: nextKey, g: nextG, f: nextG + heuristic(nx, ny) });
      }
    }
    if (!found && (fallbackPreferredPosition || fallbackAttackPosition))
      found = fallbackPreferredPosition || fallbackAttackPosition;
    if (!found) {
      if (step > fineStep) {
        recordStage('search-exhausted-coarse');
        return findPath(game, unit, target, stopWithinAttackRange, deadline, fineStep, pathOptions);
      }
      recordStage('search-exhausted');
      return [];
    }
    const gridPath = [];
    let cursor = found;
    while (cursor) {
      gridPath.push({ x: cursor.x * step, y: cursor.y * step });
      cursor = cameFrom.get(cursor.key);
    }
    gridPath.reverse();
    if (Math.hypot(gridPath[0].x - unit.x, gridPath[0].y - unit.y) > 0.5)
      gridPath.unshift({ x: unit.x, y: unit.y });
    else gridPath[0] = { x: unit.x, y: unit.y };

    const pathCostPrefix = [0];
    for (let index = 1; index < gridPath.length; index++)
      pathCostPrefix.push(
        pathCostPrefix[index - 1] +
          game.movementCostForSegment(unit, gridPath[index - 1], gridPath[index], true),
      );
    const smoothed = [gridPath[0]];
    let anchor = 0;
    while (anchor < gridPath.length - 1) {
      if (timedOut()) return retryAtFineResolution();
      let next = gridPath.length - 1;
      while (next > anchor) {
        if (timedOut()) return retryAtFineResolution();
        const candidate = gridPath[next];
        const segmentIsClear = game.isPathSegmentClear(gridPath[anchor], candidate, unit, ignoredTroops, pathOptions);
        const shortcutCost = game.movementCostForSegment(unit, gridPath[anchor], candidate, true);
        const originalCost = pathCostPrefix[next] - pathCostPrefix[anchor];
        if (segmentIsClear && shortcutCost <= originalCost + 0.01) break;
        next -= 1;
      }
      if (next === anchor) {
        if (step > fineStep)
          return findPath(game, unit, target, stopWithinAttackRange, deadline, fineStep, pathOptions);
        // A* already validated every edge in gridPath. If smoothing cannot
        // accept even the next validated edge, keep that route instead of
        // turning a successful search into a false no-path result.
        recordStage('smoothing-fallback-original-path');
        return gridPath;
      }
      smoothed.push(gridPath[next]);
      anchor = next;
    }
    return smoothed;
  
}

export function isPathSegmentClear(game, from, to, unit, ignoredTroops = [unit], pathOptions = {}) {

    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(distance / 5));
    const movementType = unit.stats.movementType || 'ground';
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      if (game.isBlockedByTerrain(x, y, unit.collisionRadius, movementType, unit, pathOptions)) return false;
    }
    return true;
  
}

function resolveDeploymentPushesInPlace(game, deployed, deadline) {
  const units = game.board.troops.filter((troop) => troop.hp > 0 && !troop.burrowed);
  const contactChain = new Set(deployed);
  const legalPosition = (unit, x, y) =>
    x >= unit.collisionRadius &&
    x <= game.board.width - unit.collisionRadius &&
    y >= unit.collisionRadius &&
    y <= game.board.height - unit.collisionRadius &&
    !game.isBlockedByTerrain(x, y, unit.collisionRadius, unit.stats.movementType || 'ground', unit);
  const timedOut = () => monotonicNow() >= deadline;
  const canDisplaceTo = (unit, x, y) => {
    if (timedOut() || !legalPosition(unit, x, y)) return false;
    const distance = Math.hypot(x - unit.x, y - unit.y);
    const steps = Math.max(1, Math.ceil(distance / 5));
    const movementType = unit.stats.movementType || 'ground';
    for (let step = 1; step <= steps; step++) {
      if (timedOut()) return false;
      const ratio = step / steps;
      if (game.isBlockedByTerrain(
        unit.x + (x - unit.x) * ratio,
        unit.y + (y - unit.y) * ratio,
        unit.collisionRadius,
        movementType,
        unit,
      )) return false;
    }
    return !timedOut();
  };
  const trySeparatePair = (a, b, normal, overlap) => {
    const massA = Math.max(0.1, Number(a.mass ?? a.stats.mass) || 1);
    const massB = Math.max(0.1, Number(b.mass ?? b.stats.mass) || 1);
    const shareA = massB / (massA + massB);
    const shareB = massA / (massA + massB);
    const distance = overlap + 0.5;
    const directions = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map((turn) => {
      const angle = Math.atan2(normal.y, normal.x) + turn * Math.PI / 12;
      return { x: Math.cos(angle), y: Math.sin(angle) };
    });
    for (const direction of directions) {
      if (timedOut()) return false;
      const aFull = { x: a.x - direction.x * distance, y: a.y - direction.y * distance };
      const bFull = { x: b.x + direction.x * distance, y: b.y + direction.y * distance };
      const aCanMove = !a.stats.isBuilding && canDisplaceTo(a, aFull.x, aFull.y);
      const bCanMove = !b.stats.isBuilding && canDisplaceTo(b, bFull.x, bFull.y);
      if (!aCanMove && !bCanMove) continue;

      let nextA;
      let nextB;
      if (aCanMove && bCanMove) {
        const weightedA = { x: a.x - direction.x * distance * shareA, y: a.y - direction.y * distance * shareA };
        const weightedB = { x: b.x + direction.x * distance * shareB, y: b.y + direction.y * distance * shareB };
        const weightedACanMove = canDisplaceTo(a, weightedA.x, weightedA.y);
        const weightedBCanMove = canDisplaceTo(b, weightedB.x, weightedB.y);
        if (weightedACanMove && weightedBCanMove) {
          nextA = weightedA;
          nextB = weightedB;
        } else if (weightedACanMove) {
          nextA = aFull;
          nextB = { x: b.x, y: b.y };
          if (!canDisplaceTo(a, nextA.x, nextA.y)) continue;
        } else if (weightedBCanMove) {
          nextA = { x: a.x, y: a.y };
          nextB = bFull;
          if (!canDisplaceTo(b, nextB.x, nextB.y)) continue;
        } else {
          continue;
        }
      } else if (aCanMove) {
        nextA = aFull;
        nextB = { x: b.x, y: b.y };
      } else {
        nextA = { x: a.x, y: a.y };
        nextB = bFull;
      }
      const changedA = Math.hypot(nextA.x - a.x, nextA.y - a.y) > 0.01;
      const changedB = Math.hypot(nextB.x - b.x, nextB.y - b.y) > 0.01;
      if (!changedA && !changedB) continue;
      a.x = nextA.x;
      a.y = nextA.y;
      b.x = nextB.x;
      b.y = nextB.y;
      if (changedA) contactChain.add(a);
      if (changedB) contactChain.add(b);
      return true;
    }
    return false;
  };

  // Propagate only through pairs that physically overlap after the prior
  // correction. Units outside this contact graph are never moved.
  for (let pass = 0; pass < Math.max(8, units.length * 2); pass++) {
    if (timedOut()) return { success: false, reason: 'timeout' };
    let changed = false;
    for (let i = 0; i < units.length; i++) {
      for (let j = i + 1; j < units.length; j++) {
        if (timedOut()) return { success: false, reason: 'timeout' };
        const a = units[i];
        const b = units[j];
        if (!unitsShareCollisionPlane(a, b)) continue;
        if (!contactChain.has(a) && !contactChain.has(b)) continue;
        const contact = collisionContact(a, b);
        const overlap = contact.overlap;
        if (overlap <= 0.01) continue;
        if (trySeparatePair(a, b, contact.normal, overlap)) changed = true;
      }
    }
    if (!changed) break;
  }
  for (let i = 0; i < units.length; i++) {
    if (timedOut()) return { success: false, reason: 'timeout' };
    for (let j = i + 1; j < units.length; j++) {
      const a = units[i];
      const b = units[j];
      if (!unitsShareCollisionPlane(a, b)) continue;
      if (!contactChain.has(a) && !contactChain.has(b)) continue;
      if (collisionContact(a, b).overlap > 0.01)
        return { success: false, reason: 'no-solution' };
    }
  }
  return { success: true, reason: null };
}

export function planDeploymentPushes(game, deployed = [], { timeLimitMs = Infinity } = {}) {
  const troopList = game.board.troops;
  const originalTroops = [...troopList];
  const units = [...new Set([
    ...originalTroops.filter((troop) => troop.hp > 0 && !troop.burrowed),
    ...deployed.filter((troop) => troop.hp > 0 && !troop.burrowed),
  ])];
  const snapshots = new Map(units.map((unit) => [unit, { x: unit.x, y: unit.y }]));
  const deadline = Number.isFinite(timeLimitMs) ? monotonicNow() + Math.max(0, timeLimitMs) : Infinity;
  for (const troop of deployed)
    if (!troopList.includes(troop)) troopList.push(troop);
  let result;
  let positions;
  try {
    result = resolveDeploymentPushesInPlace(game, deployed, deadline);
    positions = new Map(units.map((unit) => [unit, { x: unit.x, y: unit.y }]));
  } finally {
    for (const [unit, position] of snapshots) {
      unit.x = position.x;
      unit.y = position.y;
    }
    troopList.splice(0, troopList.length, ...originalTroops);
  }
  return { ...result, positions };
}

export function resolveDeploymentPushes(game, deployed = [], options = {}) {
  const plan = planDeploymentPushes(game, deployed, options);
  if (!plan.success) return plan;
  for (const [unit, position] of plan.positions) {
    unit.x = position.x;
    unit.y = position.y;
  }
  return plan;
}

export function resolveMovementCollisions(game, movedThisFrame = null, startPositions = null) {
  const units = game.board.troops.filter((troop) => troop.hp > 0 && !troop.burrowed);
  return solveCrowdDisplacements(game, units, startPositions, movedThisFrame);
}

export function canMoveSegment(game, from, to, unit ) {

    const dx = to.x - from.x,
      dy = to.y - from.y,
      distance = Math.hypot(dx, dy);
    const steps = Math.ceil(distance / 6);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        x = from.x + dx * t,
        y = from.y + dy * t;
      if (game.isBlockedByTerrain(x, y, unit.collisionRadius, unit.stats.movementType || 'ground', unit))
        return false;
    }
    return true;
  
}

export function moveAutomatically(game, unit, target, stopWhenInAttackRange, enemies, deadline = Infinity, pathOptions = {}) {

    if (!target || target.hp <= 0 || unit.stunned) return [];
    const targetIsStructure = target.type === 'base' || target.layer;
    const targetAttackRange = stopWhenInAttackRange
      ? unit.attackRangeSearchMaximumAgainst?.(target) ?? unit.attackRange ?? unit.stats?.range ?? 0
      : unit.attackRangeAgainst?.(target) ?? unit.attackRange ?? unit.stats?.range ?? 0;
    const isCapsuleTarget = target.collisionShape?.type === 'capsule';
    const targetRadius = isCapsuleTarget
      ? target.collisionShape.width / 2
      : targetIsStructure
      ? target.radius || 0
      : target.collisionRadius || RADIUS_PER_SIZE;
    const approachDistance = pathOptions.goalRadius ?? (isCapsuleTarget
      ? (stopWhenInAttackRange ? targetAttackRange : unit.sightRange) + unit.collisionRadius
      : targetIsStructure
      ? stopWhenInAttackRange
        ? targetRadius + unit.collisionRadius + Math.max(2, targetAttackRange - 4)
        : Math.max(targetRadius + unit.collisionRadius + 2, targetRadius + unit.collisionRadius + unit.sightRange - 4)
      : stopWhenInAttackRange
        ? targetAttackRange + unit.collisionRadius + targetRadius - 1
        : Math.max(2, unit.sightRange + unit.collisionRadius + targetRadius - 4));
    const restrictingZone = boundaryZoneRestrictingTarget(game.board, unit, target, approachDistance);
    if (restrictingZone) {
      game.recordMovementDiagnostic?.('movement-restrained-by-boundary-zone', unit, {
        target: target.stats?.name || target.name || target.type || (target.layer ? `${target.layer} turret` : 'arena structure'),
        targetId: target.id ?? null,
        targetPosition: { x: Number(target.x.toFixed(2)), y: Number(target.y.toFixed(2)) },
        targetDistance: Number(Math.hypot(unit.x - target.x, unit.y - target.y).toFixed(2)),
        maximumApproachDistance: Number(approachDistance.toFixed(2)),
        zone: restrictingZone.id || 'boundary zone',
        zoneGeometry: {
          shape: restrictingZone.shape || 'circle',
          center: { x: restrictingZone.x, y: restrictingZone.y },
          radius: restrictingZone.radius,
          participants: restrictingZone.participantIds || [],
        },
        reason: 'No legal attack or sight position for this target is inside the unit’s movement boundary.',
      });
      return [];
    }
    const alreadyAtGoal = stopWhenInAttackRange
      ? unit.attackDistanceFrom(target, unit) <= unit.attackRangeAgainst(target, unit) &&
        (!unit.shouldSeekPreferredAttackPosition(target) || unit.isPreferredAttackPosition(target, unit))
      : (isCapsuleTarget
        ? distanceToCollisionCapsule({ x: unit.x, y: unit.y }, target)
        : Math.hypot(unit.x - target.x, unit.y - target.y)) <= approachDistance;
    if (alreadyAtGoal) {
      clearMovementBlockStatus(unit);
      return [];
    }
    if (!pathOptions.skipDestructibleObstacleDecision && !pathOptions.forceDestructibleObstacle && !isDestructibleObstacle(target)) {
      const candidates = game.board.troops.filter((obstacle) => isDestructibleObstacle(obstacle) && obstacle.hp > 0 &&
        obstacle.team !== unit.team && obstacleBlocksMovementForUnit(obstacle, unit));
      const blockers = candidates.filter((obstacle) => {
        const distance = Math.hypot(target.x - unit.x, target.y - unit.y);
        const samples = Math.max(2, Math.ceil(distance / 20));
        for (let index = 1; index < samples; index++) {
          const ratio = index / samples;
          const point = { x: unit.x + (target.x - unit.x) * ratio, y: unit.y + (target.y - unit.y) * ratio };
          if (distanceToCollisionCapsule(point, obstacle) <= unit.collisionRadius + 1) return true;
        }
        return false;
      }).sort((a, b) => Math.hypot(unit.x - a.x, unit.y - a.y) - Math.hypot(unit.x - b.x, unit.y - b.y));
      const groups = new Map();
      for (const obstacle of blockers) {
        const key = obstacle.obstacleGroupId || obstacle.id;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(obstacle);
      }
      if (groups.size) {
        const around = game.findPath(unit, target, stopWhenInAttackRange, deadline, 20, pathOptions);
        const lengthOf = (points) => points.slice(1).reduce((sum, point, index) => sum +
          Math.hypot(point.x - points[index].x, point.y - points[index].y), 0);
        for (const group of groups.values()) {
        const obstacle = group[0];
        const groupIds = game.board.troops
          .filter((member) => group.includes(member) || (obstacle.obstacleGroupId && member.obstacleGroupId === obstacle.obstacleGroupId))
          .map((member) => member.id);
        const baseline = game.findPath(unit, target, stopWhenInAttackRange, deadline, 20,
          { ...pathOptions, ignoreObstacleIds: [...(pathOptions.ignoreObstacleIds || []), ...groupIds] });
        const excess = !around.length && baseline.length ? Infinity
          : around.length && baseline.length ? lengthOf(around) - lengthOf(baseline)
            : -Infinity;
        const threshold = Math.max(1, Number(obstacle.detourThresholdTurns || obstacle.stats?.detourThresholdTurns || 4));
        if (excess >= unit.stats.movement * threshold) {
          unit.movementObstacleTargetId = obstacle.id;
          const obstacleTargets = [...enemies, obstacle];
          return moveAutomatically(game, unit, obstacle, true, obstacleTargets, deadline,
            { ...pathOptions, skipDestructibleObstacleDecision: true, forceDestructibleObstacle: true });
        }
        }
      }
    }
    if (unit.movementObstacleTargetId && !pathOptions.forceDestructibleObstacle) {
      const forcedObstacle = game.board.troops.find((candidate) => candidate.id === unit.movementObstacleTargetId && candidate.hp > 0);
      if (forcedObstacle && obstacleBlocksMovementForUnit(forcedObstacle, unit))
        return moveAutomatically(game, unit, forcedObstacle, true, [...enemies, forcedObstacle], deadline,
          { ...pathOptions, skipDestructibleObstacleDecision: true, forceDestructibleObstacle: true });
      unit.movementObstacleTargetId = null;
    }
    let path;
    const diagnosticsStart = game.movementDiagnostics?.length || 0;
    try {
      path = game.findPath(unit, target, stopWhenInAttackRange, deadline, 20, pathOptions);
    } catch (error) {
      game.recordMovementDiagnostic?.('pathfinding-exception', unit, { error: String(error?.stack || error) });
      console.error('Automatic pathfinding failed:', error);
      return [];
    }
    if (!path.length) {
      const reason = monotonicNow() >= deadline ? 'path-timeout' : 'no-path';
      const detail = [...(game.movementDiagnostics || []).slice(diagnosticsStart)]
        .reverse()
        .find((entry) => entry.type === 'pathfinding-detail' && entry.unit === unit.stats?.name && entry.targetId === target.id);
      const targetName = target.stats?.name || target.name || target.type ||
        (target.layer ? `${target.layer} turret` : target.radius ? 'arena structure' : 'unit');
      const causes = reason === 'path-timeout'
        ? [`Le budget de recherche du chemin vers ${targetName} a expiré.`]
        : [`Aucun chemin praticable trouvé vers ${targetName} à travers les contraintes fixes du terrain.`];
      if (detail?.nearestObstacles?.length)
        causes.push(`Obstacles les plus proches : ${detail.nearestObstacles.map((obstacle) => `${obstacle.name} (marge ${obstacle.clearance})`).join(', ')}.`);
      setMovementBlockStatus(unit, {
        type: reason,
        source: 'pathfinding',
        title: reason === 'path-timeout' ? 'Pathfinding timeout' : 'No automatic path',
        causes,
        target: targetName,
        details: detail ? {
          searchStage: detail.reason,
          gridStep: detail.gridStep,
          passableCells: detail.passableCells,
          exploredCells: detail.exploredCells,
          elapsedMs: detail.elapsedMs,
        } : null,
        turn: game.turns?.turnNumber ?? null,
      });
      game.recordMovementDiagnostic?.(
        reason,
        unit,
        {
          target: targetName,
          targetId: target.id ?? null,
          targetX: target.x,
          targetY: target.y,
          targetHp: Number.isFinite(target.hp) ? Number(target.hp.toFixed(2)) : null,
          pathfindingDetail: detail || null,
          causes,
        },
      );
      return [];
    }
    const waypoints = [];
    for (let i = 1; i < path.length && unit.availableMovement > 0.5; i++) {
      let candidate = path[i];
      const dx = candidate.x - unit.x,
        dy = candidate.y - unit.y,
        distance = Math.hypot(dx, dy);
      if (game.movementCostForSegment(unit, unit, candidate) > unit.availableMovement) {
        let low = 0;
        let high = distance;
        for (let search = 0; search < 14; search++) {
          const mid = (low + high) / 2;
          const test = { x: unit.x + (dx / distance) * mid, y: unit.y + (dy / distance) * mid };
          if (game.movementCostForSegment(unit, unit, test) <= unit.availableMovement) low = mid;
          else high = mid;
        }
        candidate = { x: unit.x + (dx / distance) * low, y: unit.y + (dy / distance) * low };
      }
      const ignoredOnPath = game.board.troops.includes(target) ? [unit, target] : [unit];
      if (
        !game.isPathSegmentClear({ x: unit.x, y: unit.y }, candidate, unit, ignoredOnPath, pathOptions) ||
          game.isBlockedByTerrain(
          candidate.x,
          candidate.y,
          unit.collisionRadius,
          unit.stats.movementType || 'ground',
            unit,
            pathOptions,
        )
      )
        break;
      unit.validateFocus(enemies);
      if (unit.focus && !pathOptions.ignoreTargetEligibility) {
        const structureRadius = unit.focus.type === 'base' || unit.focus.layer ? unit.focus.radius : 0;
        const oldDistance = unit.attackDistanceTo(unit.focus);
        const targetRadius = structureRadius || unit.focus.collisionRadius || RADIUS_PER_SIZE;
        const newDistance = Math.max(
          0,
          Math.hypot(candidate.x - unit.focus.x, candidate.y - unit.focus.y) - targetRadius - unit.collisionRadius,
        );
        if (
          newDistance > unit.sightRange ||
          (newDistance > unit.attackRangeAgainst(unit.focus) && newDistance > oldDistance)
        )
          break;
      }
      const movementCost = game.movementCostForSegment(unit, unit, candidate);
      unit.x = candidate.x;
      unit.y = candidate.y;
      unit.movementRemaining -= movementCost / unit.movementSpeedMultiplier;
      waypoints.push({ x: candidate.x, y: candidate.y });
      unit.updateFocus(enemies);
      const isArenaStructure = target.type === 'base' || Boolean(target.layer);
      if (!pathOptions.ignoreTargetEligibility && !isArenaStructure && !unit.eligibleTargets(enemies).includes(target)) break;
      if (stopWhenInAttackRange && unit.attackDistanceTo(target) <= unit.attackRangeAgainst(target)) break;
      if (!stopWhenInAttackRange && !pathOptions.ignoreVisibleEnemies) {
        const visibleEnemy = unit
          .eligibleTargets(enemies)
          .some((enemy) => enemy.hp > 0 && unit.distanceToEdge(enemy) <= unit.sightRange);
        if (visibleEnemy) break;
      }
    }

    if (
      stopWhenInAttackRange && !pathOptions.ignoreTargetEligibility &&
      unit.attackDistanceTo(target) > unit.attackRangeAgainst(target) &&
      unit.availableMovement > 0.5
    ) {
      const dx = target.x - unit.x;
      const dy = target.y - unit.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
        const structureRadius = target.type === 'base' || target.layer ? target.radius : 0;
        const desiredDist =
          structureRadius > 0
            ? structureRadius + unit.collisionRadius + Math.max(2, unit.attackRangeAgainst(target) - 4)
            : Math.max(2, unit.attackRangeAgainst(target) + unit.collisionRadius + (target.collisionRadius || RADIUS_PER_SIZE) - 1);
        if (dist > desiredDist) {
          const maxMove = Math.min(dist - desiredDist, unit.availableMovement);
          const dir = { x: dx / dist, y: dy / dist };
          let low = 0;
          let high = maxMove;
          let best = null;
          for (let s = 0; s < 12; s++) {
            const mid = (low + high) / 2;
            const testPt = { x: unit.x + dir.x * mid, y: unit.y + dir.y * mid };
            if (
              game.canMoveSegment(unit, testPt, unit) &&
              game.movementCostForSegment(unit, unit, testPt) <= unit.availableMovement
            ) {
              low = mid;
              best = testPt;
            } else {
              high = mid;
            }
          }
          if (best && low > 0.5) {
            const movementCost = game.movementCostForSegment(unit, unit, best);
            unit.movementRemaining -= movementCost / unit.movementSpeedMultiplier;
            unit.x = best.x;
            unit.y = best.y;
            waypoints.push({ x: best.x, y: best.y });
          }
        }
      }
    }

    return waypoints;
  
}
