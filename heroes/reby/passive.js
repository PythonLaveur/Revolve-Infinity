import { HERO_STATS } from '../../stats/heroes/reby/index.js';
import { REBY_DRONE_STATS } from '../../stats/heroes/reby/summons.js';
import { movementTypeOf } from '../../combat/units/movement_mode.js';
export { HERO_STATS };
import { Troop } from '../../combat/units/troop.js';
import { collisionRadiusOf } from '../../combat/units/stats.js';
import { applyResistance } from '../../combat/units/damage.js';

export const heroId = 'reby';

export function spawnRebyDrone(game, reby, target) {
    const droneData = REBY_DRONE_STATS;
    const { hpFraction, damageMultiplier, splashRadius, waveSize, ...droneStats } = droneData;
    const stats = {
      ...droneStats,
      hp: Math.round(reby.effectiveScalingStats.hp * hpFraction),
      atk: reby.effectiveScalingStats.atk,
    };
    const dx = target.x - reby.x;
    const dy = target.y - reby.y;
    const distance = Math.hypot(dx, dy) || 1;
    const droneRadius = game.collisionRadiusForStats(stats);
    const forward = { x: dx / distance, y: dy / distance };
    const side = { x: -forward.y, y: forward.x };
    const index = reby.droneWaveIndex || 0;
    const lane = (index % 3) - 1;
    const spawn = {
      x: Math.max(
        droneRadius,
        Math.min(game.board.width - droneRadius, reby.x + forward.x * 48 + side.x * lane * 30),
      ),
      y: Math.max(
        droneRadius,
        Math.min(game.board.height - droneRadius, reby.y + forward.y * 48 + side.y * lane * 30),
      ),
    };
    reby.droneWaveIndex = index + 1;
    const drone = new Troop(stats, reby.team, spawn.x, spawn.y);
    drone.summonedBy = reby;
    drone.isDrone = true;
    drone.isMinion = true;
    drone.stunned = false;
    drone.ac = 0;
    drone.droneTarget = target;
    drone.droneDamage = Math.round(reby.effectiveScalingStats.atk * damageMultiplier);
    drone.droneDamageType = 'magic';
    drone.droneSplashRadius = splashRadius;
    drone.facing = Math.atan2(forward.y, forward.x);
    game.addTroop(drone);
    return drone;
  
}

export function droneTarget(game, drone) {

    const enemies = game.targetsFor(drone);
    if (drone.rushTarget && drone.rushTarget.hp > 0 && enemies.includes(drone.rushTarget)) {
      drone.droneTarget = drone.rushTarget;
      return drone.rushTarget;
    }

    const nextTarget = drone.selectTarget(enemies, {
      maxRange: drone.sightRange,
      fallbackTarget: drone.droneTarget,
      allowOutOfRangeFallback: true,
    });
    if (nextTarget !== drone.droneTarget) {
      drone.droneTarget = nextTarget;
      drone.rushTarget = null;
      drone.isUntargetable = false;
    }
    return drone.droneTarget;
  
}

export function finishDroneMovement(game, drone) {

    const target = drone.rushTarget || droneTarget(game, drone);
    if (!target) {
      drone.hp = 0;
      drone.detonateOnArrival = false;
      return;
    }
    if (drone.distanceToEdge(target) > 2) {
      drone.detonateOnArrival = false;
      return;
    }
    const enemies = game.targetsFor(drone);
    const dragonTarget = game.neutralDragonTargetFor(drone.team);
    const blastTargets = [...enemies, ...(dragonTarget && !enemies.includes(dragonTarget) ? [dragonTarget] : [])].filter(
      (enemy) => enemy.hp > 0 && drone.distanceTo(enemy) <= drone.droneSplashRadius + (enemy.radius || enemy.collisionRadius || 0),
    );
    const alsoHitsAir = blastTargets.some((enemy) => movementTypeOf(enemy) === 'air');
    for (const blastTarget of blastTargets) {
      const resistance = blastTarget.stats
        ? drone.droneDamageType === 'magic'
          ? blastTarget.stats.magicResist
          : blastTarget.stats.armor
        : drone.droneDamageType === 'magic'
          ? blastTarget.magicResist
          : blastTarget.armor;
      const damage = applyResistance(drone.droneDamage, resistance || 0, drone.droneDamageType);
      game.applyDamage(blastTarget, damage, drone, {
        damageType: drone.droneDamageType,
        alsoHitsAir,
        mitigationRatio: drone.droneDamage > 0 ? Math.max(0, Math.min(1, damage / drone.droneDamage)) : 1,
      });
    }
    game.board.impacts.push({
      x: drone.x,
      y: drone.y,
      radius: drone.droneSplashRadius,
      duration: 0.45,
      remainingSeconds: 0.45,
      kind: 'drone-explosion',
      team: drone.team,
    });
    game.addEvent(
      `${game.teamName(drone.team)} kamikaze drone explodes for ${blastTargets.length} magic hit${blastTargets.length === 1 ? '' : 's'}.`,
      drone.team,
    );
    drone.hp = 0;
    drone.isUntargetable = false;
    drone.detonateOnArrival = false;
    game.resolveStructureOutcomes();
  
}

function startDroneRush(game, drone, target) {
  if (!target || target.hp <= 0) return false;
  drone.droneTarget = target;
  drone.rushTarget = target;
  drone.isUntargetable = true;
  const dx = target.x - drone.x;
  const dy = target.y - drone.y;
  const distance = Math.hypot(dx, dy);
  const detonationDistance = collisionRadiusOf(target) + drone.collisionRadius + 2;
  if (distance <= detonationDistance) {
    drone.detonateOnArrival = true;
    finishDroneMovement(game, drone);
    return true;
  }
  drone.facing = Math.atan2(dy, dx);
  drone.waypoints = [{
    x: target.x - (dx / distance) * detonationDistance,
    y: target.y - (dy / distance) * detonationDistance,
  }];
  drone.detonateOnArrival = true;
  return true;
}

export function planDroneMovement(game, drone) {

    const target = droneTarget(game, drone);
    if (!target) {
      drone.hp = 0;
      return null;
    }
    const targetRadius = collisionRadiusOf(target);
    const detonationDistance = targetRadius + drone.collisionRadius + 2;
    const dx = target.x - drone.x;
    const dy = target.y - drone.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= detonationDistance) {
      finishDroneMovement(game, drone);
      return null;
    }
    const startX = drone.x;
    const startY = drone.y;
    const direction = { x: dx / distance, y: dy / distance };
    drone.facing = Math.atan2(direction.y, direction.x);
    const edgeDistance = Math.max(0, distance - targetRadius - drone.collisionRadius);
    const waypoints = [];

    // Use the ordinary movement budget to approach attack range. If this
    // step reaches the range threshold, append the fire-spirit style rush to
    // the same movement plan instead of waiting for the next turn.
    if (!drone.rushTarget && edgeDistance > drone.attackRange) {
      const approach = Math.min(drone.movementRemaining, edgeDistance - drone.attackRange);
      if (approach > 0) {
        const approachPoint = {
          x: drone.x + direction.x * approach,
          y: drone.y + direction.y * approach,
        };
        waypoints.push(approachPoint);
        drone.x = approachPoint.x;
        drone.y = approachPoint.y;
        drone.movementRemaining = Math.max(0, drone.movementRemaining - approach);
      }
      if (edgeDistance - approach > drone.attackRange + 0.01)
        return waypoints.length ? { startX, startY, waypoints } : null;
    }

    drone.rushTarget = target;
    drone.isUntargetable = drone.distanceToEdge(target) <= drone.attackRange;
    const rushDistance = Math.hypot(target.x - drone.x, target.y - drone.y);
    if (rushDistance <= detonationDistance) {
      finishDroneMovement(game, drone);
      return null;
    }
    const detonationPoint = {
      x: target.x - ((target.x - drone.x) / rushDistance) * detonationDistance,
      y: target.y - ((target.y - drone.y) / rushDistance) * detonationDistance,
    };
    waypoints.push(detonationPoint);
    drone.x = detonationPoint.x;
    drone.y = detonationPoint.y;
    drone.detonateOnArrival = true;
    return { startX, startY, waypoints };
  
}

export function onBuildingTurn(game, building) {
  if (building.stats.id !== heroId) return false;
  building.spawnTurns -= 1;
  if (building.spawnTurns <= 0) {
    const target = building.selectTarget(game.targetsFor(building), {
      maxRange: building.sightRange,
      allowOutOfRangeFallback: true,
    });
    if (target) {
      const waveSize = REBY_DRONE_STATS.waveSize;
      for (let i = 0; i < waveSize; i++) spawnRebyDrone(game, building, target);
      game.addEvent(`${game.teamName(building.team)} Reby launches ${waveSize} kamikaze drones.`, building.team);
    }
    building.spawnTurns = building.stats.spawnIntervalTurns;
  }
  return true;
}
export function planTurnMovement(game, unit, deadline) {
  if (!unit.isDrone) return null;
  const movement = planDroneMovement(game, unit, deadline);
  return { handled: true, waypoints: movement?.waypoints || [] };
}
export function onFrameUpdate(game, drone, moveStep) {
  if (!drone.isDrone) return false;
  if (drone.hp > 0 && drone.isMoving()) {
    drone.updateMovement(moveStep);
  }
  if (drone.hp > 0) {
    if (drone.rushTarget && drone.distanceToEdge(drone.rushTarget) <= drone.attackRange) {
      drone.isUntargetable = true;
    } else if (!drone.rushTarget) {
      const target = droneTarget(game, drone);
      if (target && drone.distanceToEdge(target) <= drone.attackRange)
        startDroneRush(game, drone, target);
    }
    if (!drone.isMoving() && drone.detonateOnArrival) finishDroneMovement(game, drone);
  }
  return true;
}

export default function createHeroBehavior() {
  return {
    heroId,
    onBuildingTurn,
    planTurnMovement,
    onFrameUpdate,
  };
}
