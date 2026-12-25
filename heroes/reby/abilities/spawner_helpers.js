import { Troop } from '../../../combat/units/troop.js';
import { scaleDamage } from '../../../combat/units/damage.js';
import { FOUNDRY_UNIT_STATS } from '../../../stats/heroes/reby/summons.js';

export function placeSummonedBuilding(game, caster, ability, x, y, validatedPlacement = null) {
  const role = ability.summonBuilding;
  const template = ability.buildingStats;
  const stats = {
    ...template,
    hp: scaleDamage(caster.effectiveScalingStats, ability.buildingHealthScaling || {}),
    buildingLifetimeTurns: ability.buildingLifetimeTurns,
    spawnRole: role,
    spawnIntervalTurns: ability.spawnIntervalTurns || 4,
    spawnedHp: scaleDamage(caster.effectiveScalingStats, ability.spawnedHpScaling || {}),
    spawnedAtk: scaleDamage(caster.effectiveScalingStats, ability.spawnedAtkScaling || {}),
    spawnedUnitStats: FOUNDRY_UNIT_STATS,
  };
  const position = validatedPlacement || game.findPlacementPosition(caster.team, x, y, stats);
  if (!position) return null;
  const building = new Troop(stats, caster.team, position.x, position.y);
  building.summonedBy = caster;
  building.summonAbilityId = ability.id;
  building.stunned = false;
  building.isSummon = true;
  building.spawnTurns = ability.spawnIntervalTurns || 4;
  return game.addTroop(building, { directBuildingPlacement: true }) ? building : null;
}

export function spawnFoundryTroop(game, building) {
  const ranged = building.stats.spawnRole === 'ranged';
  const template = building.stats.spawnedUnitStats[ranged ? 'ranged' : 'melee'];
  const stats = {
    ...template,
    hp: building.stats.spawnedHp,
    atk: building.stats.spawnedAtk,
    color: building.team === 0 ? '#55e1dd' : '#ff6978',
  };
  const enemy = building.selectTarget(game.targetsFor(building), {
    maxRange: building.sightRange,
    allowOutOfRangeFallback: true,
  });
  const angleToEnemy = enemy
    ? Math.atan2(enemy.y - building.y, enemy.x - building.x)
    : building.team === 0
      ? 0
      : Math.PI;
  let position = null;
  for (const distance of [48, 68, 88]) {
    for (const lateral of [0, -26, 26, -52, 52]) {
      const candidate = {
        x: building.x + Math.cos(angleToEnemy) * distance - Math.sin(angleToEnemy) * lateral,
        y: building.y + Math.sin(angleToEnemy) * distance + Math.cos(angleToEnemy) * lateral,
      };
      const collisionRadius = game.collisionRadiusForStats(stats);
      if (
        candidate.x < collisionRadius ||
        candidate.x > game.board.width - collisionRadius ||
        candidate.y < collisionRadius ||
        candidate.y > game.board.height - collisionRadius
      ) continue;
      if (game.isBlockedByTerrain(candidate.x, candidate.y, collisionRadius, 'ground')) continue;
      position = candidate;
      break;
    }
    if (position) break;
  }
  if (!position) return false;
  const troop = new Troop(stats, building.team, position.x, position.y);
  troop.summonedBy = building.summonedBy;
  troop.stunned = false;
  troop.facing = angleToEnemy;
  game.addTroop(troop);
  return true;
}
