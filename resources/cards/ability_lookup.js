export function getAbilityForCard(abilities, card) {
  if (card?.kind !== 'ability' || typeof card.abilityId !== 'string') return null;
  return abilities?.[card.abilityId] ?? null;
}

export function getAbilityCardTargeting(card, ability) {
  if (!ability) return null;
  return card?.targetingOverride || ability.targeting || (ability.heal ? 'self' : 'area');
}
