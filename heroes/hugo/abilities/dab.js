import { addEnergy } from '../passive.js';

export const abilityId = 'dab';

export function validateAbility(game, hero, data) {
  if (!data.requiresStructureInAttackRange) return null;
  const inRange = [...game.board.turrets, ...game.board.towers,
    ...game.board.troops.filter((unit) => unit.stats.isBuilding)]
    .some((building) => building.hp > 0 && hero.attackDistanceTo(building) <= hero.attackRange);
  return inRange ? null : { valid: false, message: `${data.name} requires a building in ${hero.stats.name}'s attack range` };
}

export function activateAbility(game, hero, data) {
  if (!data.energyGain) return false;
  addEnergy(game, hero, data.energyGain);
  return false;
}

export default { abilityId, validateAbility, activateAbility };
