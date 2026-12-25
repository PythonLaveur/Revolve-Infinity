import { HERO_STATS, PASSIVE_STATS } from '../../stats/heroes/xinyu_tang/index.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';

export const heroId = 'xinyu_tang';

function awardDamageEnergy(game, xinyu, target, damage) {
  if (target?.team === xinyu.team || !(damage > 0) || xinyu.hp <= 0) return;
  game.gainEnergy(xinyu, damage * PASSIVE_STATS.energyPerDamage, xinyu);
  const passive = PASSIVE_STATS;
  if (xinyu.energy <= passive.energyThreshold) return;
  const consumedEnergy = game.consumeEnergy(xinyu, passive.energyThreshold, xinyu);
  const shieldAmount = consumedEnergy * passive.shieldPerEnergy;
  const shieldId = `xinyu-statistical-shield-${xinyu.id}`;
  const existingShield = xinyu.effects.find((effect) => effect.id === shieldId && effect.remainingAmount > 0);
  if (existingShield) {
    existingShield.remainingAmount += shieldAmount;
    return;
  }
  xinyu.addEffect({
    id: shieldId,
    type: 'shield',
    displayLabel: 'Gestion des risques',
    description: 'Absorbe les dégâts magiques et psychologiques, et bloque les contrôles et debuffs tant que le bouclier tient.',
    remainingAmount: shieldAmount,
    shieldDamageTypes: passive.shieldDamageTypes,
    controlImmunity: passive.controlImmunity,
    debuffImmunity: passive.debuffImmunity,
    activeUntilRemoved: true,
    iconUrl: EFFECT_ICON_URLS[passive.shieldIconKey],
    sourceUnit: xinyu,
    sourceActionType: heroId,
  });
}

export function onBasicAttack(game, xinyu, target, damage) {
  awardDamageEnergy(game, xinyu, target, damage);
}

export function onAbilityHit(game, xinyu, _ability, target, damage) {
  awardDamageEnergy(game, xinyu, target, damage);
}

export default function createPassiveBehavior() {
  return { onBasicAttack, onAbilityHit };
}
