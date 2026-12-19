export const abilityId = 'rayka_relay';

export function validateAbility(game, rayka, data) {
  if (!data.requireNoFocus) return null;
  rayka.validateFocus(game.targetsFor(rayka));
  return rayka.focus
    ? { valid: false, message: `${data.name} can only be used while ${rayka.stats.name} has no focus` }
    : null;
}

export default { abilityId, validateAbility };
