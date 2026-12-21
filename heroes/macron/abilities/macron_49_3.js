import { EffectSystem } from '../../../combat/effects/system.js';
export const abilityId = 'macron_49_3';

export function validateAbility(_game, macron) {
  return macron.effects.some((effect) => effect.type === 'macron-policy-cost' && effect.remainingTurns > 0)
    ? { valid: true }
    : { valid: false, message: '49.3 is only available during Quoi qu’il en coûte.' };
}

export function castAbility(game, macron, data) {
  if (data.id !== abilityId) return;
  const cost = macron.effects.find((effect) => effect.type === 'macron-policy-cost' && effect.remainingTurns > 0);
  const previousPen = (macron.stats.energyPenPerPoint || 0) * macron.energy;
  const spent = game.consumeEnergy(macron, macron.energy, abilityId);
  game.applyHealing(macron, macron.maxHp * data.healFractionPerEnergy * spent, macron);
  const lifesteal = macron.effects.find((effect) => effect.type === 'macron-lifesteal' && effect.remainingTurns > 0);
  if (lifesteal) lifesteal.fraction += data.lifestealPerEnergy * spent;
  EffectSystem.cleanse(macron);
  const duration = Math.max(1, cost?.remainingTurns || 1);
  macron.addEffect({ id: `${abilityId}-${macron.id}`, type: 'macron-49-3', category: 'buff', displayLabel: '49.3', remainingTurns: duration, flatArmorPenetrationBonus: previousPen * 0.5, flatMagicPenetrationBonus: previousPen * 0.5, healingReceivedMultiplier: data.alliedHealingReceivedMultiplier, shieldReceivedMultiplier: data.alliedShieldReceivedMultiplier, sourceUnit: macron });
  return { handled: true };
}

export default { abilityId, validateAbility, castAbility };
