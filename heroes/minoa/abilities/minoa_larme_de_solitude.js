import data from '../../../stats/heroes/minoa/abilities/minoa_larme_de_solitude.js';

export const abilityId = data.id;

function targetsForStrike(game, strike) {
  const radius = strike.radius ?? data.radius;
  return game.board.troops.filter((target) => target.hp > 0 && target.team !== strike.team && !target.burrowed &&
    Math.hypot(target.x - strike.x, target.y - strike.y) <= radius + target.collisionRadius);
}

export function resolveStrikeImpact(game, minoa, strike) {
  if (strike.abilityId !== abilityId) return false;
  const victims = targetsForStrike(game, strike);
  const linkedGroups = new Map();
  for (const victim of victims) {
    const link = victim.effects.find((effect) => effect.type === 'minoa-enemy-link' && effect.linkId);
    const key = link?.linkId || victim.id;
    if (!linkedGroups.has(key)) linkedGroups.set(key, []);
    linkedGroups.get(key).push(victim);
  }
  const groupCount = linkedGroups.size;
  game.showDamageArea({ x: strike.x, y: strike.y, radius: strike.radius ?? data.radius, team: strike.team });
  if (groupCount > 0) {
    const perTargetRatio = data.totalDamageRatio / (groupCount * groupCount);
    for (const victim of victims)
      game.damageWithAbility({ ...data, actionInstanceId: `${abilityId}:strike:${game.turns.turnNumber}`, scaling: { apt: perTargetRatio } }, minoa, victim);
  }
  return true;
}

export function resolveDelayedStrike(game, minoa, strike) {
  if (strike.abilityId !== abilityId) return false;
  game.board.attackAnimations.push({
    kind: 'sprite-sequence', framesKey: data.strikeAnimationFramesKey,
    x: strike.x, y: strike.y, width: data.strikeAnimationWidth, height: data.strikeAnimationHeight,
    elapsed: 0, duration: data.strikeAnimationDurationSeconds,
    fallHeight: data.strikeAnimationFallHeightUnits,
    onProjectileImpact: () => resolveStrikeImpact(game, minoa, strike),
  });
  return true;
}

export default { abilityId, resolveDelayedStrike, resolveStrikeImpact };
