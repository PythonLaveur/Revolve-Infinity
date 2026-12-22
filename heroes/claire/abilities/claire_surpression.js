export const abilityId = 'claire_surpression';

export function castAbility(_game, claire, data) {
  claire.addEffect({
    id: `${data.id}-${claire.id}`,
    type: 'claire-surpression',
    category: 'buff',
    displayLabel: 'Surpression',
    icon: '✹',
    statModifiers: {
      basicAttackRadius: data.basicAttackRadiusMultiplier,
      basicAttackDamage: data.basicAttackDamageMultiplier,
    },
    remainingTurns: data.duration,
    sourceUnit: claire,
    sourceActionType: data.id,
  });
  return { handled: true };
}

export default { abilityId, castAbility };
