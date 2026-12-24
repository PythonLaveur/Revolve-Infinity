import { clearRaySlowEffects } from './grande_fleur_arc_en_ciel_radieux.js';

export const abilityId = 'grande_fleur_surcharge_prismique';

function totalSlowPercent(target) {
  const counted = new Set();
  let total = 0;
  for (const effect of target.effects || []) {
    if (!['move-speed', 'ac-generation'].includes(effect.type) || !(effect.multiplier < 1)) continue;
    const key = effect.sourceActionId || effect.sourceActionType || effect.id;
    if (counted.has(key)) continue;
    counted.add(key);
    total += (1 - effect.multiplier) * 100 * (effect.stacks || 1);
  }
  return total;
}

export function castAbility(game, flower, data, context) {
  const target = context.target;
  if (!target || target.hp <= 0) return { handled: true };
  const energy = Math.max(0, flower.energy || 0);
  const slowPercent = totalSlowPercent(target);
  const damage = Math.round(target.maxHp * (
    data.baseTargetMaxHpPercent + data.slowPercentCoefficient * slowPercent + data.energyPercentCoefficient * energy
  ) / 100);
  if (energy > 0) {
    game.consumeEnergy(flower, energy, abilityId);
    clearRaySlowEffects(game, flower);
  }
  game.board.impacts.push({
    kind: 'grande-fleur-prismatic-overload',
    x: target.x,
    y: target.y,
    radius: Math.max(18, target.collisionRadius || 14),
    remainingSeconds: 0.6,
    duration: 0.6,
    team: flower.team,
  });
  game.applyDamage(target, damage, flower, {
    damageType: 'true',
    sourceActionType: abilityId,
    actionId: context.actionId,
    ranged: true,
  });
  return { handled: true };
}

export default { abilityId, castAbility };
