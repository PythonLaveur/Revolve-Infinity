import { HERO_STATS } from '../../stats/heroes/xinyu_tang/index.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';

export const heroId = 'xinyu_tang';

function awardDamageEnergy(game, xinyu, target, damage) {
  if (target?.team === xinyu.team || !(damage > 0) || xinyu.hp <= 0) return;
  game.gainEnergy(xinyu, damage * HERO_STATS.passive.energyPerDamage, xinyu);
  const passive = HERO_STATS.passive;
  if (xinyu.energy + 1e-8 < passive.energyThreshold || xinyu.effects.some((effect) => effect.type === 'xinyu-statistical-shield')) return;
  game.consumeEnergy(xinyu, passive.energyThreshold, xinyu);
  xinyu.addEffect({
    id: `xinyu-statistical-shield-${xinyu.id}-${game.turns.turnNumber}`,
    type: 'shield',
    displayLabel: 'Gestion des risques',
    description: 'Absorbe les dégâts magiques et confère une immunité aux contrôles tant que le bouclier tient.',
    remainingAmount: xinyu.maxHp * passive.shieldMaxHpFraction,
    shieldDamageTypes: ['magic'],
    controlImmunity: true,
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
