import { RADIUS_PER_SIZE } from '../../combat/units/stats.js';
import { clearMovementBlockStatus } from '../movement/block_status.js';

export const ManualMovementSystem = (Base) => class ManualMovementSystem extends Base {
  move(unit, x, y) {
    if (this.winner !== null || this.phase !== 'battle') return false;
    if (unit.burrowed || unit.isClone || unit.isDrone || unit.stats.isBuilding) return false;
    if (unit.team !== this.turns.currentTeam) return false;
    if (unit.isMoving()) return false;
    if (unit.effects.some((effect) => effect.type === 'confused')) {
      this.message =
        'Confused: this troop cannot receive manual movement commands';
      return false;
    }
    unit.validateFocus(this.targetsFor(unit));
    const wasEvacuating = unit.isVortexEvacuating;
    const isEvacuatingFromCentral = !this.isAirUnit(unit) && this.board.centralHazard.phase === 'warning' &&
      this.isOnCentralPassage(unit.x, unit.y);
    if (!this.isAirUnit(unit) && this.board.centralHazard.phase === 'warning' && this.isOnCentralPassage(x, y) && !isEvacuatingFromCentral) {
      this.message = 'The central island and bridges are being evacuated';
      return false;
    }
    if (isEvacuatingFromCentral) unit.isVortexEvacuating = true;
    const dx = x - unit.x,
      dy = y - unit.y,
      distance = Math.hypot(dx, dy);
    if (distance < 1) {
      unit.isVortexEvacuating = wasEvacuating;
      return true;
    }
    const direction = { x: dx / distance, y: dy / distance };
    let maxDistance = distance;
    if (this.movementCostForSegment(unit, unit, { x: unit.x + (dx / distance) * maxDistance, y: unit.y + (dy / distance) * maxDistance }) > unit.availableMovement) {
      let costLow = 0;
      let costHigh = maxDistance;
      for (let i = 0; i < 14; i++) {
        const test = (costLow + costHigh) / 2;
        const point = { x: unit.x + (dx / distance) * test, y: unit.y + (dy / distance) * test };
        if (this.movementCostForSegment(unit, unit, point) <= unit.availableMovement) costLow = test;
        else costHigh = test;
      }
      maxDistance = costLow;
    }
    let low = 0,
      high = maxDistance,
      furthest = { x: unit.x, y: unit.y };
    for (let i = 0; i < 14; i++) {
      const test = (low + high) / 2;
      const candidate = { x: unit.x + direction.x * test, y: unit.y + direction.y * test };
      if (this.canMoveSegment(unit, candidate, unit)) {
        low = test;
        furthest = candidate;
      } else high = test;
    }
    if (
      unit.focus &&
      !isEvacuatingFromCentral &&
      Math.max(
        0,
        Math.hypot(furthest.x - unit.focus.x, furthest.y - unit.focus.y) -
          (unit.focus.type === 'base' || unit.focus.layer
            ? unit.focus.radius
              : unit.focus.collisionRadius || RADIUS_PER_SIZE),
      ) > unit.attackRange
    ) {
      unit.isVortexEvacuating = wasEvacuating;
      this.message = 'Movement would move the focus outside attack range';
      return false;
    }
    if (low < 1) {
      unit.isVortexEvacuating = wasEvacuating;
      this.message = 'Movement blocked';
      return false;
    }
    const movementCost = this.movementCostForSegment(unit, unit, furthest);
    unit.movementRemaining -= movementCost / unit.movementSpeedMultiplier;
    unit.waypoints = [{ x: furthest.x, y: furthest.y }];
    clearMovementBlockStatus(unit);
    this.message = `Moved ${Math.round(low)}; ${Math.round(unit.movementRemaining)} movement left`;
    return true;
  }
};
