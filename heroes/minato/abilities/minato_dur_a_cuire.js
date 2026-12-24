import data from '../../../stats/heroes/minato/abilities/minato_dur_a_cuire.js';
export const abilityId = data.id;

export function castAbility(_game, minato, ability) {
  if (ability.id !== abilityId) return;
  const speedPoints = minato.effectiveAttributes.movement / 14;
  const defensePercent = speedPoints * data.movementSpeedPointsPerDefensePercent;
  minato.addEffect({
    id: `${abilityId}-${minato.id}-${_game.turns.turnNumber}`, type: 'defense',
    armor: minato.armor * defensePercent / 100,
    magicResist: minato.magicResist * defensePercent / 100,
    rangedDamageTakenMultiplier: data.rangedDamageTakenMultiplier,
    airDamageTakenMultiplier: data.airDamageTakenMultiplier,
    remainingTurns: data.duration, sourceUnit: minato, sourceActionType: abilityId,
    displayLabel: 'Dur à cuire',
  });
  return { handled: true };
}

export function modifyIncomingDamage(_game, minato, target, amount, source, context) {
  const sourceIsAir = source?.stats?.movementType === 'air';
  if (target !== minato || (!context?.ranged && !sourceIsAir)) return;
  const effect = minato.effects.find((item) => item.sourceActionType === abilityId);
  if (!effect) return;
  const multiplier = sourceIsAir ? effect.airDamageTakenMultiplier : effect.rangedDamageTakenMultiplier;
  return { handled: true, amount: amount * (Number.isFinite(multiplier) ? multiplier : 1) };
}

export default { abilityId, castAbility, modifyIncomingDamage };
