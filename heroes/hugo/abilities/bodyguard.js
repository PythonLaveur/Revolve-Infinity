export const abilityId = 'bodyguard';

export function activateAbility(_game, hero, data, target) {
  if (!data.hugoWall) return false;
  const angle = hero.facing ?? (hero.team === 0 ? 0 : Math.PI);
  hero.addEffect({
    id: `${data.id}-wall`, type: 'line-barrier', displayLabel: 'Guard Wall', selectedAlly: target, angle,
    length: data.wallWidth, frontOffset: 22,
    damageReductionForce: data.wallDamageReductionForce,
    towerDamageReductionForce: data.wallTowerDamageReductionForce,
    remainingTurns: data.duration,
  });
  hero.addEffect({ id: `${data.id}-slow`, type: 'move-speed', multiplier: data.selfMoveSpeedMultiplier, remainingTurns: data.duration });
  return true;
}

export default { abilityId, activateAbility };
