export function cancelTargetingContinuation(game) {
  const continuation = game.targetingContinuation;
  if (!continuation) return false;
  game.applyHeroHook(continuation.caster, 'cancelAbilityTargeting', continuation.abilityId);
  game.targetingContinuation = null;
  return true;
}
