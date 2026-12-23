import { movementTypeOf } from './movement_mode.js';

export function isDestructibleObstacle(target) {
  return Boolean(target?.isDestructibleObstacle || target?.stats?.isDestructibleObstacle);
}

export function obstacleBlocksMovementForUnit(obstacle, unit) {
  if (!obstacle || !unit) return true;
  const teams = obstacle.blocksMovementForTeams || obstacle.stats?.blocksMovementForTeams;
  if (Array.isArray(teams) && !teams.includes(unit.team)) return false;
  const types = obstacle.blocksMovementTypes || obstacle.stats?.blocksMovementTypes;
  if (Array.isArray(types) && !types.includes(movementTypeOf(unit))) return false;
  return true;
}
