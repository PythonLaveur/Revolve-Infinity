import data from '../../../stats/heroes/amelie/abilities/amelie_taille.js';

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
  amelie.amelieCharge = {
    abilityId,
    targetId: context.target.id,
    multiplier,
    actionId: context.actionId,
  };
  const path = game.findPath(amelie, context.target);
  if (path.length <= 1) {
    amelie.waypoints = [];
    amelie.dashingTo = context.target;
    amelie.amelieChargePendingImpact = true;
    return { handled: true };
  }
  amelie.waypoints = path.slice(1);
  amelie.movementRemaining = Math.max(amelie.movementRemaining, path.reduce((total, point, index) => {
    const previous = index === 0 ? amelie : path[index - 1];
    return total + Math.hypot(point.x - previous.x, point.y - previous.y);
  }, 0));
  amelie.dashingTo = context.target;
  amelie.ignoreUnitCollisions = true;
  amelie.resolveUnitCollisionsOnStop = true;
  amelie.facing = Math.atan2(context.target.y - amelie.y, context.target.x - amelie.x);
  if (source) amelie.amelieCharge.aggressorId = source.id;
  return { handled: true };
}

export function onDashComplete(game, amelie) {
  const charge = amelie.amelieCharge;
  if (!charge || charge.abilityId !== abilityId) return;
  amelie.amelieCharge = null;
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
    amelie.ignoreUnitCollisions = true;
    amelie.resolveUnitCollisionsOnStop = true;
  }
  game.board.attackAnimations.push({
    kind: 'melee', style: 'hook', attacker: amelie, target,
    from: { x: amelie.x, y: amelie.y }, damageType: 'physical', elapsed: 0,
    duration: ability.hitAnimationDurationSeconds,
  });
}

export default { abilityId, validateAbility, castAbility, onDashComplete };
