export const abilityId = 'kaguya_force_field';

export function onHealthDamage(game, kaguya, target, source, healthDamage, flags) {
  if (
    kaguya.hp <= 0 ||
    kaguya.team !== target?.team ||
    !source ||
    source.team === target.team ||
    flags.skipReflection
  ) return;
  const field = kaguya.effects.find(
    (effect) => effect.type === 'damage-reflect' && effect.remainingTurns > 0,
  );
  if (!field || kaguya.distanceToEdge(target) > field.radius) return;
  const reflectTarget = source.isNeutralDragonSource
    ? source.dragon.damageProxyForTeam(target.team)
    : source;
  game.applyDamage(reflectTarget, Math.round(healthDamage * field.multiplier), target, {
    skipReflection: true,
    damageType: flags.damageType || 'physical',
    mitigationRatio: flags.mitigationRatio,
  });
}

export default { abilityId, onHealthDamage };
