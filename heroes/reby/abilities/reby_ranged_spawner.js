import { placeSummonedBuilding } from '../passive.js';

export const abilityId = 'reby_ranged_spawner';

export function castAbility(game, reby, ability, context) {
  if (!ability.summonBuilding) return null;
  placeSummonedBuilding(game, reby, ability, context.x, context.y, context.summonPlacement);
  return { handled: true };
}

export default { abilityId, castAbility };
