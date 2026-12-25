import data from '../../../stats/heroes/xinyu_tang/abilities/xinyu_tang_hypothese_normalite.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

function gaussianWeight(distance, sigma) {
  return Math.exp(-(distance * distance) / (2 * sigma * sigma));
}

function strikeTargets(game, xinyu, strike) {
  const targets = [...game.board.troops, ...game.board.turrets, ...game.board.towers];
  const dragon = game.neutralDragonTargetFor(xinyu.team);
  if (dragon) targets.push(dragon);
  return [...new Set(targets)]
    .filter((target) => target.hp > 0 && target.team !== strike.team && !target.burrowed && !target.isUntargetable)
    .map((target) => ({ target, distance: Math.hypot(target.x - strike.x, target.y - strike.y) }))
    .filter(({ target, distance }) => distance <= strike.radius + collisionRadiusOf(target));
}

export function resolveStrikeImpact(game, xinyu, strike) {
  const sigma = data.radius / data.gaussianSigmaRadiusRatio;
  const actionId = strike.id || `${abilityId}:${xinyu.id}:${xinyu.combatActionSequence || game.turns.turnNumber}`;
  for (const { target, distance } of strikeTargets(game, xinyu, strike)) {
    const density = gaussianWeight(distance, sigma);
    game.damageWithAbility({
      ...data,
      actionInstanceId: `${actionId}:hit:${target.id}`,
      damageType: 'magic',
      scaling: Object.fromEntries(Object.entries(data.maxTickDamageScaling)
        .map(([attribute, value]) => [attribute, value * density])),
    }, xinyu, target, { ranged: true });
    if (target.hp <= 0) continue;
    const movementMultiplier = 1 - data.maximumSlowFraction * density;
    target.addEffect({
      id: `${abilityId}-slow-${xinyu.id}-${actionId}-${target.id}`,
      type: 'move-speed',
      category: 'debuff',
      displayLabel: 'Hypothèse de normalité',
      description: `Ralentissement actuel : ${Math.round((1 - movementMultiplier) * 100)} %.`,
      multiplier: movementMultiplier,
      remainingTurns: data.duration,
      iconUrl: EFFECT_ICON_URLS[data.effectIconKey],
      sourceUnit: xinyu,
      sourceActionType: abilityId,
    });
  }
  return true;
}

export function resolveDelayedStrike(game, xinyu, strike) {
  if (strike.abilityId !== abilityId) return false;
  game.showDamageArea({ x: strike.x, y: strike.y, radius: strike.radius, team: strike.team, abilityId });
  game.board.attackAnimations.push({
    kind: 'sprite-sequence',
    framesKey: data.strikeAnimationFramesKey,
    x: strike.x,
    y: strike.y,
    width: data.strikeAnimationWidth,
    height: data.strikeAnimationHeight,
    elapsed: 0,
    duration: data.strikeAnimationDurationSeconds,
    onProjectileImpact: () => resolveStrikeImpact(game, xinyu, strike),
  });
  return true;
}

export default { abilityId, resolveDelayedStrike, resolveStrikeImpact };
