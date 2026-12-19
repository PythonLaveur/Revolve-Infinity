export const abilityId = 'rayka_aegis';

export function activateAbility(_game, rayka, data) {
  rayka.addEffect({
    id: `${data.id}-active`, type: 'rayka-aegis',
    healMultiplier: data.aegisHealMultiplier,
    energyPerHit: data.energyPerStormHit,
    remainingTurns: data.duration,
  });
  return true;
}

export default { abilityId, activateAbility };
