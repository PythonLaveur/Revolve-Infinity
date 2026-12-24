export function abilityCanSelectArenaTargets(ability) {
  return Boolean(
    ability?.targetArenaStructures ||
    ability?.damage ||
    ability?.damageFraction ||
    ability?.targetMaxHpFraction ||
    (ability?.scaling && ability?.damageType),
  );
}

export function cancelTargetingContinuation(game) {
  const continuation = game.targetingContinuation;
  if (!continuation) return false;
  game.applyHeroHook(continuation.caster, 'cancelAbilityTargeting', continuation.abilityId);
  game.targetingContinuation = null;
  return true;
}
