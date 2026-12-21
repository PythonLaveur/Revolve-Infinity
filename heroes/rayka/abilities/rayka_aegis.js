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

export function onHealthDamage(_game, rayka, target, _source, healthDamage) {
  if (rayka.hp <= 0 || rayka.burrowed || rayka.team === target?.team || !target?.stats) return;
  for (const effect of rayka.effects.filter((active) => active.type === 'damage-to-shield')) {
    if (rayka.distanceToEdge(target) > effect.triggerRadius) continue;
    const shieldId = `${effect.id}-generated`;
    let shield = rayka.effects.find((active) => active.id === shieldId);
    if (!shield) {
      rayka.addEffect({ id: shieldId, type: 'shield', remainingAmount: 0, remainingTurns: effect.remainingTurns });
      shield = rayka.effects.find((active) => active.id === shieldId);
    }
    shield.remainingAmount += healthDamage * effect.multiplier;
  }
}

export default { abilityId, activateAbility, onHealthDamage };
