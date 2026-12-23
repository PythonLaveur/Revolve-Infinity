import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';

export const abilityId = 'medhi_tranquillisant';

function dashEndpoint(game, medhi, data, x, y) {
  const dx = x - medhi.x;
  const dy = y - medhi.y;
  const aimDistance = Math.hypot(dx, dy);
  if (!Number.isFinite(aimDistance) || aimDistance < 1) return null;
  const directionX = dx / aimDistance;
  const directionY = dy / aimDistance;
  const start = { x: medhi.x, y: medhi.y };
  const distance = data.range;
  const end = {
    x: Math.max(medhi.collisionRadius, Math.min(game.board.width - medhi.collisionRadius, medhi.x + directionX * distance)),
    y: Math.max(medhi.collisionRadius, Math.min(game.board.height - medhi.collisionRadius, medhi.y + directionY * distance)),
  };
  if (game.isPathSegmentClear(start, end, medhi, game.board.troops)) return end;

  let low = 0;
  let high = 1;
  for (let iteration = 0; iteration < 18; iteration++) {
    const fraction = (low + high) / 2;
    const candidate = {
      x: start.x + (end.x - start.x) * fraction,
      y: start.y + (end.y - start.y) * fraction,
    };
    if (game.isPathSegmentClear(start, candidate, medhi, game.board.troops)) low = fraction;
    else high = fraction;
  }
  if (Math.hypot(end.x - start.x, end.y - start.y) * low < 1) return null;
  return {
    x: start.x + (end.x - start.x) * low,
    y: start.y + (end.y - start.y) * low,
  };
}

export function validateAbility(game, medhi, data, _target, _card, x, y) {
  if (data.id !== abilityId) return;
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x - medhi.x, y - medhi.y) < 1)
    return { valid: false, message: 'Choisis une direction pour le dash.' };
  return dashEndpoint(game, medhi, data, x, y)
    ? { valid: true }
    : { valid: false, message: 'Un obstacle bloque le dash dès son départ.' };
}

export function castAbility(game, medhi, data, context) {
  if (data.id !== abilityId) return;
  const dx = context.x - medhi.x;
  const dy = context.y - medhi.y;
  const start = { x: medhi.x, y: medhi.y };
  const end = dashEndpoint(game, medhi, data, context.x, context.y);
  if (!end) return { handled: true };
  medhi.facing = Math.atan2(dy, dx);
  medhi.waypoints = [end];
  medhi.ignoreUnitCollisions = true;
  medhi.resolveUnitCollisionsOnStop = true;
  medhi.medhiDashAbilityId = abilityId;
  medhi.medhiDashStart = start;
  medhi.medhiDashEnd = end;
  medhi.medhiDashHitIds = new Set();
  medhi.medhiAmbulanceActive = true;
  return { handled: true };
}

function pointSegmentDistance(point, start, end) {
  const dx = end.x - start.x, dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)) : 0;
  return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
}

export function onPostMovementFrame(game, medhi, starts) {
  if (medhi.medhiDashAbilityId !== abilityId || medhi.medhiDashHitIds.size) return;
  const previous = starts.get(medhi) || medhi.medhiDashStart;
  const current = { x: medhi.x, y: medhi.y };
  const data = game.abilities[abilityId];
  const target = game.board.troops.filter((unit) => unit.team !== medhi.team && unit.hp > 0 && !unit.burrowed &&
    !unit.isUntargetable && movementTypeOf(unit) === 'ground' && !medhi.medhiDashHitIds.has(unit.id) &&
    pointSegmentDistance(unit, previous, current) <= data.dashCollisionCorridorWidth / 2 + collisionRadiusOf(unit))
    .sort((a, b) => pointSegmentDistance(a, previous, current) - pointSegmentDistance(b, previous, current))[0];
  if (target) {
    medhi.medhiDashHitIds.add(target.id);
    target.addEffect({
      id: `${abilityId}-force-${medhi.id}`, type: 'force-reduction', category: 'debuff',
      displayLabel: 'Tranquillisé', statModifiers: { force: data.forceMultiplier },
      remainingTurns: data.duration, sourceUnit: medhi, sourceActionType: abilityId,
    });
  }
}

export function onDashComplete(_game, medhi) {
  if (medhi.medhiDashAbilityId !== abilityId) return;
  const game = _game;
  if (!medhi.medhiDashHitIds.size) {
    const data = game.abilities[abilityId];
    const candidates = game.board.troops.filter((unit) => unit.team !== medhi.team && unit.hp > 0 && !unit.burrowed &&
      !unit.isUntargetable && movementTypeOf(unit) === 'ground' &&
      pointSegmentDistance(unit, medhi.medhiDashStart, { x: medhi.x, y: medhi.y }) <= data.dashCollisionCorridorWidth / 2 + collisionRadiusOf(unit))
      .sort((a, b) => pointSegmentDistance(a, medhi.medhiDashStart, { x: medhi.x, y: medhi.y }) -
        pointSegmentDistance(b, medhi.medhiDashStart, { x: medhi.x, y: medhi.y }));
    const target = candidates[0];
    if (target) target.addEffect({
      id: `${abilityId}-force-${medhi.id}`, type: 'force-reduction', category: 'debuff',
      displayLabel: 'Tranquillisé', statModifiers: { force: data.forceMultiplier }, remainingTurns: data.duration,
      sourceUnit: medhi, sourceActionType: abilityId,
    });
  }
  medhi.medhiDashAbilityId = null;
  medhi.medhiDashStart = null;
  medhi.medhiDashEnd = null;
  medhi.medhiDashHitIds = null;
  medhi.medhiAmbulanceActive = false;
  medhi.ignoreUnitCollisions = false;
}

export default { abilityId, validateAbility, castAbility, onPostMovementFrame, onDashComplete };
