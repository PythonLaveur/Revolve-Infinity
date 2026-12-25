import data from '../../../stats/heroes/amelie/abilities/amelie_taille.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';

export const abilityId = data.id;

function aggravatingSource(game, amelie, target) {
  const sinceId = amelie.amelieAggravationEventId || 0;
  const nearbyEvents = game.history.allyAttackedWithin(target, data.aggravationRadius, sinceId)
    .filter((event) => game.stats[event.source?.stats?.id]);
  const sources = [...new Set(nearbyEvents.map((event) => event.source))];
  return sources.sort((a, b) =>
    (a.prePassiveAttributes?.force ?? a.stats.force) - (b.prePassiveAttributes?.force ?? b.stats.force),
  )[0] || null;
}

function aggravationMultiplier(game, amelie, target) {
  const source = aggravatingSource(game, amelie, target);
  if (!source) return { multiplier: 1, source: null };
  const attackerForce = Math.max(0, source.prePassiveAttributes?.force ?? source.stats.force);
  const victimForce = Math.max(0.01, amelie.prePassiveAttributes?.force ?? amelie.stats.force);
  const bonus = Math.min(data.aggravationMaxBonus, Math.sqrt(attackerForce / victimForce));
  return { multiplier: 1 + bonus, source };
}

export function validateAbility(game, amelie, _ability, target) {
  if (!target || !game.stats[target.stats?.id] || target.team === amelie.team)
    return { valid: false, message: 'Select an enemy hero.' };
  const { multiplier } = aggravationMultiplier(game, amelie, target);
  if (amelie.attackDistanceTo(target) > data.baseTargetRange * multiplier)
    return { valid: false, message: `Target is outside the current ${Math.round(data.baseTargetRange * multiplier)}-unit range.` };
  return { valid: true };
}

export function castAbility(game, amelie, ability, context) {
  if (ability.id !== abilityId) return;
  const { multiplier, source } = aggravationMultiplier(game, amelie, context.target);
  amelie.amelieAggravationEventId = game.history.sequence - 1;
  const start = { x: amelie.x, y: amelie.y };
  const dx = context.target.x - start.x;
  const dy = context.target.y - start.y;
  const distance = Math.hypot(dx, dy);
  const direction = distance > 0 ? { x: dx / distance, y: dy / distance } : {
    x: Math.cos(amelie.facing || 0), y: Math.sin(amelie.facing || 0),
  };
  const contactDistance = Math.max(0, distance - amelie.collisionRadius - collisionRadiusOf(context.target) + 0.5);
  const intendedEnd = {
    x: start.x + direction.x * contactDistance,
    y: start.y + direction.y * contactDistance,
  };
  let dashEnd = intendedEnd;
  let reachedTarget = game.isPathSegmentClear(start, intendedEnd, amelie, game.board.troops);
  if (!reachedTarget) {
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 20; iteration++) {
      const progress = (low + high) / 2;
      const candidate = {
        x: start.x + (intendedEnd.x - start.x) * progress,
        y: start.y + (intendedEnd.y - start.y) * progress,
      };
      if (game.isPathSegmentClear(start, candidate, amelie, game.board.troops)) low = progress;
      else high = progress;
    }
    dashEnd = {
      x: start.x + (intendedEnd.x - start.x) * low,
      y: start.y + (intendedEnd.y - start.y) * low,
    };
  }
  amelie.amelieCharge = {
    abilityId,
    targetId: context.target.id,
    multiplier,
    actionId: context.actionId,
    reachedTarget,
  };
  const dashDistance = Math.hypot(dashEnd.x - start.x, dashEnd.y - start.y);
  amelie.waypoints = dashDistance > 0.5 ? [dashEnd] : [];
  amelie.movementRemaining = Math.max(amelie.movementRemaining, dashDistance);
  amelie.dashingTo = context.target;
  amelie.ignoreUnitCollisions = dashDistance > 0.5;
  amelie.ignoreObstaclesDuringDash = false;
  amelie.resolveUnitCollisionsOnStop = true;
  amelie.facing = Math.atan2(context.target.y - amelie.y, context.target.x - amelie.x);
  if (source) amelie.amelieCharge.aggressorId = source.id;
  return { handled: true };
}

export function onDashComplete(game, amelie) {
  const charge = amelie.amelieCharge;
  if (!charge || charge.abilityId !== abilityId) return;
  amelie.amelieCharge = null;
  amelie.ignoreUnitCollisions = false;
  amelie.ignoreObstaclesDuringDash = false;
  amelie.resolveUnitCollisionsOnStop = false;
  amelie.dashingTo = null;
  if (!charge.reachedTarget) return;
  const target = game.board.troops.find((unit) => unit.id === charge.targetId && unit.hp > 0);
  if (!target) return;
  const ability = game.abilities[abilityId];
  const actionData = {
    ...ability,
    scaling: { ...ability.scaling, force: ability.scaling.force * charge.multiplier },
    actionInstanceId: charge.actionId,
  };
  game.damageWithAbility(actionData, amelie, target);
  const force = amelie.effectiveAttributes.force * ability.baseKnockbackForceMultiplier * charge.multiplier;
  game.knockbackTarget(amelie, target, force);
  if (target.knockbackWaypoints?.length) {
    amelie.waypoints = target.knockbackWaypoints.map((point) => ({ ...point }));
    amelie.dashingTo = target;
    // The approach dash is intangible, but the post-hit follow-through is a
    // normal physical displacement and must collide with nearby units.
    amelie.ignoreUnitCollisions = false;
    amelie.resolveUnitCollisionsOnStop = true;
  }
  game.board.attackAnimations.push({
    kind: 'melee', style: 'hook', attacker: amelie, target,
    from: { x: amelie.x, y: amelie.y }, damageType: 'physical', elapsed: 0,
    duration: ability.hitAnimationDurationSeconds,
  });
}

export default { abilityId, validateAbility, castAbility, onDashComplete };
