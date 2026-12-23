export const abilityId = 'trump_dragon_shield';

export function castAbility(_game, dragon, data) {
  const amount = dragon.maxHp * data.shieldFractionOfMaxHp;
  dragon.addEffect({
    id: `${data.id}-${dragon.id}`,
    type: 'shield',
    remainingAmount: amount,
    remainingTurns: data.duration,
    displayLabel: data.name,
  });
  return { handled: true };
}

export default { abilityId, castAbility };
