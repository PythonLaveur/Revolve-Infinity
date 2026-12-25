import { PASSIVE_STATS } from '../../stats/heroes/david_lisnard/index.js';
import { HERO_STATS } from '../../stats/heroes/david_lisnard/index.js';
import { effectWeightOf } from '../../combat/units/effect_weight.js';
import { grantEnergy, grantSourceEnergy } from './energy.js';

export { HERO_STATS };
export const heroId = 'david_lisnard';

export function beforeBasicAttack(game, david) {
  const profile = david.stats.basicAttack;
  const threshold = profile.empoweredEnergyThreshold;
  david.davidEmpoweredBasicEnergy = david.energy >= threshold ? david.energy : 0;
  if (david.davidEmpoweredBasicEnergy > 0)
    game.consumeEnergy(david, david.davidEmpoweredBasicEnergy, 'basic-attack');
  return null;
}

export function onBasicAttack(game, david, _primaryTarget, _totalDamage, profile, hitTargets = []) {
  for (const target of hitTargets) {
    if (profile.energyPerTarget > 0)
      grantEnergy(game, david, profile.energyPerTarget * effectWeightOf(target), target);
    const spent = david.davidEmpoweredBasicEnergy || 0;
    if (!spent || !target || target.hp <= 0 || target.isNeutralDragonTarget) continue;
    const reduction = david.effectiveAttributes.force * profile.empoweredArmorReductionPerForce *
      (1 + spent / profile.empoweredArmorReductionEnergyDivisor);
    target.addEffect({
      id: `david-empowered-attack-armor-${david.id}`,
      type: 'defense',
      category: 'debuff',
      isNegative: true,
      displayLabel: 'Armor reduced by David',
      armor: -reduction,
      magicResist: 0,
      sourceUnit: david,
      sourceActionId: david.currentCombatActionId || 'basic-attack',
    });
  }
  david.davidEmpoweredBasicEnergy = 0;
}

export function onHealthDamage(game, david, damagedTarget, source, healthDamage, flags = {}) {
  if (damagedTarget !== david || healthDamage <= 0) return;
  const actionId = flags.actionId || 'untyped-damage';
  grantSourceEnergy(
    game,
    david,
    source,
    flags.sourceActionType || actionId.replace(/:\d+$/, ''),
    actionId,
    'damage',
    PASSIVE_STATS.energyPerDamageEvent,
  );
}

export function onHostileEffectApplied(game, david, target, effect, source) {
  if (target !== david) return;
  grantSourceEnergy(
    game,
    david,
    source,
    effect.sourceActionType || effect.id,
    effect.sourceActionId || effect.id,
    'hostile-effect',
    PASSIVE_STATS.energyPerHostileEffect,
  );
}

export default function createHeroBehavior() {
  return { heroId, beforeBasicAttack, onBasicAttack, onHealthDamage, onHostileEffectApplied };
}
