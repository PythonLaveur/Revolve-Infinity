import data from '../../../stats/heroes/xinyu_tang/abilities/xinyu_tang_hypothese_normalite.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

function gaussianWeight(distance, sigma) {
  return Math.exp(-(distance * distance) / (2 * sigma * sigma));
}

function targets(game, xinyu, field) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers,
    ...(game.neutralDragonTargetFor(xinyu.team) ? [game.neutralDragonTargetFor(xinyu.team)] : [])]
    .filter((target) => target.hp > 0 && target.team !== xinyu.team && !target.burrowed && !target.isUntargetable)
    .map((target) => ({ target, distance: Math.hypot(target.x - field.x, target.y - field.y) }))
    .filter(({ target, distance }) => distance <= field.radius + collisionRadiusOf(target));
}

function tickField(game, xinyu, field, damage = true) {
  game.showDamageArea({ x: field.x, y: field.y, radius: field.radius, team: xinyu.team, abilityId });
  for (const { target, distance } of targets(game, xinyu, field)) {
    const density = gaussianWeight(distance, field.sigma);
    if (damage) game.damageWithAbility({
      ...data,
      actionInstanceId: field.actionId,
      damageType: 'magic',
      scaling: Object.fromEntries(Object.entries(data.maxTickDamageScaling)
        .map(([attribute, value]) => [attribute, value * density])),
    }, xinyu, target, { ranged: true });
    const movementMultiplier = 1 - data.maximumSlowFraction * density;
    target.addEffect({
      id: `${abilityId}-slow-${xinyu.id}-${field.actionId}`,
      type: 'move-speed',
      category: 'debuff',
      displayLabel: 'Hypothèse de normalité',
      description: `Ralentissement actuel : ${Math.round((1 - movementMultiplier) * 100)} %.`,
      multiplier: movementMultiplier,
      remainingTurns: 1,
      refreshOnly: true,
      iconUrl: EFFECT_ICON_URLS[data.effectIconKey],
      sourceUnit: xinyu,
      sourceActionType: abilityId,
    });
  }
}

export function castAbility(game, xinyu, ability, context) {
  if (ability.id !== abilityId) return null;
  const field = {
    actionId: context.actionId,
    x: context.x,
    y: context.y,
    radius: data.radius,
    sigma: data.radius / data.gaussianSigmaRadiusRatio,
    remainingTurns: data.duration,
  };
  xinyu.normalityFields ||= [];
  xinyu.normalityFields.push(field);
  game.board.visualZones.push({
    abilityId,
    caster: xinyu,
    team: xinyu.team,
    x: field.x,
    y: field.y,
    radius: field.radius,
    remainingTurns: data.duration * 2,
    visual: { fill: '#428cff22', stroke: '#71b5ff99', lineWidth: 3, opacity: 0.8 },
  });
  tickField(game, xinyu, field);
  field.remainingTurns -= 1;
  return { handled: true };
}

export function onTurnEnd(game, xinyu) {
  if (!xinyu.normalityFields?.length) return;
  for (const field of xinyu.normalityFields) {
    if (field.remainingTurns <= 0) continue;
    tickField(game, xinyu, field);
    field.remainingTurns -= 1;
  }
  xinyu.normalityFields = xinyu.normalityFields.filter((field) => field.remainingTurns > 0);
  game.board.visualZones = game.board.visualZones.filter((zone) => zone.abilityId !== abilityId || zone.caster !== xinyu || xinyu.normalityFields.some((field) => field.x === zone.x && field.y === zone.y));
}

export default { abilityId, castAbility, onTurnEnd };
