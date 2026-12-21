import { placeSummonedBuilding, spawnFoundryTroop } from './spawner_helpers.js';

export const abilityId = 'reby_ranged_spawner';

export function castAbility(game, reby, ability, context) {
  if (!ability.summonBuilding) return null;
  placeSummonedBuilding(game, reby, ability, context.x, context.y, context.summonPlacement);
  return { handled: true };
}

export function onBuildingTurn(game, building) {
  if (!building) return false;
  if (building.summonAbilityId !== abilityId) return false;
  building.spawnTurns -= 1;
  if (building.spawnTurns <= 0)
    building.spawnTurns = spawnFoundryTroop(game, building) ? building.stats.spawnIntervalTurns : 1;
  return true;
}

export default { abilityId, castAbility, onBuildingTurn };
