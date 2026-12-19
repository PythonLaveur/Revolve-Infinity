import { applyRookieMark } from '../passive.js';

export const abilityId = 'rocket';

export function onAbilityHit(game, rookie, data, target) {
  if (data.applyRookieMark) applyRookieMark(game, rookie, target);
}

export default { abilityId, onAbilityHit };
