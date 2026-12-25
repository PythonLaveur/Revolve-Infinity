import { empoweredEnergy } from './helpers.js';

export const abilityId = 'david_lisnard_il_se_passe_quelque_chose';

function transformationEffect(david) {
  return david.effects.find((effect) => effect.id === `${abilityId}-${david.id}`);
}

export function validateAbility(_game, david) {
  if (transformationEffect(david))
    return { valid: false, message: 'David is already in this transformation.' };
  return { valid: true };
}

export function castAbility(game, david, data) {
  if (transformationEffect(david)) return { handled: true };
  const spent = empoweredEnergy(david, data, game);
  game.applyDamage(david, david.maxHp * data.healthCostMaxHpRatio, david, {
    damageType: 'true',
    skipDamageMitigationHooks: true,
    skipDamageAmplifiers: true,
    actionId: data.id,
  });
  if (david.hp <= 0) return { handled: true };
  david.addEffect({
    id: `${data.id}-${david.id}`,
    type: 'david-transformation',
    category: 'buff',
    displayLabel: 'Il se passe quelque chose',
    remainingTurns: data.totalDuration,
    preparationTurnsRemaining: data.preparationDuration,
    preparationEnergyGained: 0,
    energyGainMultiplier: data.energyGainMultiplier,
    damageReduction: david.effectiveAttributes.force * data.incomingDamageReductionPerForce +
      spent * data.empoweredDamageReductionPerEnergySpent,
    empoweredEnergySpent: spent,
    sourceUnit: david,
    sourceActionId: data.actionInstanceId || data.id,
  });
  game.addEvent(`${david.stats.name} begins transforming.`, david.team);
  return { handled: true };
}

function beginTransformation(game, david, effect, data) {
  if (effect.transformed) return;
  const gained = effect.preparationEnergyGained || 0;
  const hpBonus = gained * data.transformedHealthPerEnergyGained +
    effect.empoweredEnergySpent * data.empoweredHealthPerEnergySpent;
  const forceBonus = gained * data.transformedForcePerEnergyGained +
    effect.empoweredEnergySpent * data.empoweredForcePerEnergySpent;
  effect.transformed = true;
  effect.originalSize = david.size;
  effect.originalMaxHp = david.maxHp;
  effect.originalForce = david.stats.force;
  effect.originalVisualIconId = david.visualIconId;
  david.size *= data.transformedSizeMultiplier;
  game.reconcileUnitSizeChange(david);
  david.maxHp += hpBonus;
  david.hp = Math.min(david.maxHp, david.hp + hpBonus);
  david.stats.force += forceBonus;
  david.visualIconId = 'david_lisnard_transformed';
}

function endTransformation(david, effect) {
  if (!effect.transformed) return;
  david.size = effect.originalSize;
  david.maxHp = effect.originalMaxHp;
  david.hp = Math.min(david.hp, david.maxHp);
  david.stats.force = effect.originalForce;
  david.visualIconId = effect.originalVisualIconId || null;
}

export function modifyIncomingDamage(_game, david, target, amount) {
  if (target !== david || amount <= 0) return null;
  const transformation = transformationEffect(david);
  if (!transformation) return null;
  return { handled: true, target, amount: Math.max(0, amount - transformation.damageReduction), owner: david };
}

export function onTurnEnd(game, david) {
  const effect = transformationEffect(david);
  if (!effect || effect.preparationTurnsRemaining <= 0) return;
  effect.preparationTurnsRemaining -= 1;
  if (effect.preparationTurnsRemaining === 0) {
    beginTransformation(game, david, effect, game.abilities[abilityId]);
    game.addEvent(`${david.stats.name} transforms.`, david.team);
  }
}

export function onEffectExpired(_game, david, _target, effect) {
  if (effect.type === 'david-transformation') endTransformation(david, effect);
}

export default { abilityId, validateAbility, castAbility, modifyIncomingDamage, onTurnEnd, onEffectExpired };
