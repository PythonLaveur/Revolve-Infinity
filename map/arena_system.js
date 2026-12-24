import { GAME_PARAMS } from '../stats/constants/index.js';
import { NEUTRAL_DRAGON_STATS } from '../stats/dragons/dragon.js';
import { RADIUS_PER_SIZE } from '../combat/units/stats.js';
import { boundaryZoneBlocksMovement } from './boundary_zones.js';
import { isHoovering, movementTypeOf, unitsShareCollisionPlane } from '../combat/units/movement_mode.js';
import { distanceToCollisionCapsule } from '../combat/units/stats.js';
import { obstacleBlocksMovementForUnit } from '../combat/units/obstacle_rules.js';

export const ArenaSystem = (Base) => class ArenaSystem extends Base {
  cleanBoundaryZones() {
    const livingIds = new Set(this.board.troops.filter((unit) => unit.hp > 0).map((unit) => unit.id));
    this.board.boundaryZones = (this.board.boundaryZones || []).filter((zone) =>
      zone.active !== false && (!zone.participantIds?.length || zone.participantIds.every((id) => livingIds.has(id))),
    );
  }
  isOnGrass(troop) {
    if (!troop || troop.stats?.isBuilding) return false;
    const { x, y } = troop;
    const river = this.board.river;
    const insideRiver =
      x >= river.x && x <= river.x + river.w && y >= river.y && y <= river.y + river.h;
    const onWater = insideRiver && !this.isOnBridge(x, y);
    if (onWater) return false;
    const onBuilding = [...this.board.turrets, ...this.board.towers, ...this.board.troops].some(
      (building) =>
        building !== troop &&
        building.hp > 0 &&
        (building.stats?.isBuilding || building.layer || building.type === 'base') &&
        Math.hypot(building.x - x, building.y - y) <
          (building.radius || building.collisionRadius || RADIUS_PER_SIZE) + troop.collisionRadius,
    );
    return (
      !onBuilding &&
      this.board.grassPatches.some(
        (patch) =>
          patch.team === troop.team &&
          patch.remainingTurns > 0 &&
          Math.hypot(patch.x - x, patch.y - y) <= patch.radius + troop.collisionRadius,
      )
    );
  }
  allyBonusMultiplier(troop) {
    return this.isOnGrass(troop) ? 1.4 : 1;
  }
  isInsideEnemyTurretAttackRange(team, x, y, unitRadius = 0) {
    const structures = [...this.board.turrets, ...this.board.towers];
    return structures.some((structure) =>
      structure.team !== team && structure.hp > 0 &&
      Math.hypot(structure.x - x, structure.y - y) <= structure.range + structure.radius + unitRadius,
    );
  }
  teamMovementSpeedMultiplier(unit) {
    const stacks = (this.players[unit.team]?.dragonStacks?.air || 0) +
      (unit.effects || []).reduce((total, effect) => total +
        (effect.elementalStackEquivalent?.element === 'air'
          ? Math.max(0, Number(effect.elementalStackEquivalent.count) || 0)
          : 0), 0);
    if (!stacks) return 1;
    const perStack = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'air').movementSpeedPerStack;
    const inEnemyRange = this.isInsideEnemyTurretAttackRange(unit.team, unit.x, unit.y, unit.collisionRadius);
    return 1 + stacks * perStack * (inEnemyRange ? 2 : 1);
  }
  isInsideCentralIsland(x, y) {
    const hazard = this.board.centralHazard;
    return Math.hypot(x - hazard.x, y - hazard.y) <= hazard.islandRadius;
  }
  isOnCentralSmallBridge(x, y) {
    const hazard = this.board.centralHazard;
    return hazard.phase !== 'vortex' && hazard.smallBridges.some(
      (bridge) => x >= bridge.x && x <= bridge.x + bridge.w && y >= bridge.y && y <= bridge.y + bridge.h,
    );
  }
  isOnCentralPassage(x, y) {
    const hazard = this.board.centralHazard;
    return hazard.phase !== 'vortex' &&
      (this.isInsideCentralIsland(x, y) || this.isOnCentralSmallBridge(x, y));
  }
  isOnCentralSlowTerrain(x, y) {
    return this.isOnCentralPassage(x, y);
  }
  isAirUnit(unit) {
    return movementTypeOf(unit) === 'air';
  }
  centralTerrainSpeedMultiplier(x, y, unit = null) {
    return !this.isAirUnit(unit) && this.isOnCentralSlowTerrain(x, y)
      ? this.board.centralHazard.slowMovementMultiplier
      : 1;
  }
  movementCostForSegment(unit, from, to, forPathfinding = false) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (!distance) return 0;
    const segmentSpeed = unit.movementSpeedMultiplierForSegment?.(from, to) || 1;
    if (this.isAirUnit(unit)) return distance / segmentSpeed;
    const steps = Math.max(1, Math.ceil(distance / 8));
    let cost = 0;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      const onSlowTerrain = this.isOnCentralSlowTerrain(x, y);
      cost += distance / steps / this.centralTerrainSpeedMultiplier(x, y, unit) / segmentSpeed *
        (forPathfinding && onSlowTerrain ? this.board.centralHazard.pathfindingPenalty : 1);
    }
    return cost;
  }
  tickCentralHazard() {
    const hazard = this.board.centralHazard;
    if (hazard.phase === 'dormant' && this.turns.turnNumber > hazard.warningAfterTurns) {
      if (this.neutralDragon?.alive && this.neutralDragon.isEnraged()) {
        if (!this.neutralDragonCollapseDelayLogged) {
          this.addEvent('The enraged dragon is holding the island together. The collapse countdown will begin when it calms or is defeated.', null);
          this.neutralDragonCollapseDelayLogged = true;
        }
        return;
      }
      hazard.phase = 'warning';
      hazard.warningTurnsRemaining = hazard.warningDurationTurns;
      hazard.collapseDelayedByDragon = false;
      this.neutralDragonCollapseDelayLogged = false;
      this.addEvent(`The dragon nest is destabilizing! All units must leave the central island and small bridges within ${hazard.warningDurationTurns} turns.`, null);
      return;
    }
    if (hazard.phase !== 'warning') return;
    hazard.warningTurnsRemaining -= 1;
    if (hazard.warningTurnsRemaining <= 0) {
      if (this.neutralDragon?.alive && this.neutralDragon.isEnraged()) {
        hazard.collapseDelayedByDragon = true;
        if (!this.neutralDragonCollapseDelayLogged) {
          this.addEvent('The enraged dragon is holding the island together. The vortex collapse is delayed.', null);
          this.neutralDragonCollapseDelayLogged = true;
        }
        return;
      }
      const swallowedTroops = this.board.troops.filter(
        (troop) => troop.hp > 0 && !this.isAirUnit(troop) && this.isOnCentralPassage(troop.x, troop.y),
      );
      hazard.phase = 'vortex';
      hazard.collapseDelayedByDragon = false;
      hazard.warningTurnsRemaining = 0;
      for (const troop of swallowedTroops) {
        troop.hp = 0;
        this.addEvent(`${troop.stats.name} was swallowed by the central vortex.`, troop.team);
      }
      this.board.removeDefeated();
      for (const player of this.players) player.units = player.units.filter((troop) => troop.hp > 0);
      if (this.neutralDragon?.alive) {
        this.neutralDragon.alive = false;
        this.neutralDragonRespawnAt = this.turns.turnNumber + GAME_PARAMS.neutralDragon.respawnDelayTurns;
        this.announceNeutralDragon(this.neutralDragon, 'vortex');
      }
      this.addEvent('The vortex swallowed the dragon island and its small bridges.', null);
    }
  }
  tickGrassPatches() {
    for (const patch of this.board.grassPatches) patch.remainingTurns -= 1;
    this.board.grassPatches = this.board.grassPatches.filter((patch) => patch.remainingTurns > 0);
  }
  isBlockedByTerrain(x, y, radius = 20, movementType = 'ground', unit = null, pathOptions = {}) {
    if (unit?.ignoreObstaclesDuringDash)
      return x < radius || x > this.board.width - radius || y < radius || y > this.board.height - radius;
    if (unit && boundaryZoneBlocksMovement(this.board, unit, x, y, radius)) return true;
    const hazard = this.board.centralHazard;
    if (this.neutralDragon?.alive && hazard.phase !== 'vortex' &&
      Math.hypot(this.neutralDragon.x - x, this.neutralDragon.y - y) < this.neutralDragon.collisionRadius + radius + 0.5)
      return true;
    const onIsland = this.isInsideCentralIsland(x, y);
    const onSmallBridge = this.isOnCentralSmallBridge(x, y);
    const effectiveMovementType = movementTypeOf(unit) === 'air' ? 'air' : movementType;
    if (effectiveMovementType !== 'air' && hazard.phase === 'warning' && (onIsland || onSmallBridge) && !unit?.isVortexEvacuating)
      return true;
    if (effectiveMovementType === 'air') return false;
    // The small bridges and the arena bridges are traversable based on the
    // unit center. Keep the lake shoreline on the same rule so a unit's
    // collision radius does not create an impassable lip before the bridge.
    const insideLake = Math.hypot(x - hazard.x, y - hazard.y) < hazard.lakeRadius;
    if (insideLake && hazard.phase === 'vortex') return true;
    if (insideLake && !onIsland && !onSmallBridge) return true;
    const river = this.board.river;
    const inRiver =
      x + radius > river.x &&
      x - radius < river.x + river.w &&
      y + radius > river.y &&
      y - radius < river.y + river.h;
    if (inRiver && !isHoovering(unit) && !unit?.stats?.riverTraversal) {
      // A troop may use the bridge as soon as its center is on it. Requiring
      // the full collision circle to fit blocked the approach from either bank.
      const onBridge = this.isOnBridge(x, y) || onIsland || onSmallBridge;
      if (!onBridge) return true;
    }
    for (const turret of this.board.turrets) {
      const structureRadius = turret.radius ?? RADIUS_PER_SIZE * turret.size;
      if (turret.hp > 0 && Math.hypot(turret.x - x, turret.y - y) < structureRadius + radius + 0.5) {
        return true;
      }
    }
    for (const tower of this.board.towers) {
      const structureRadius = tower.radius ?? RADIUS_PER_SIZE * tower.size;
      if (tower.hp > 0 && Math.hypot(tower.x - x, tower.y - y) < structureRadius + radius + 0.5) {
        return true;
      }
    }
    // Summoned buildings are fixed terrain for path planning and movement.
    // Ordinary troops remain pushable and are deliberately excluded here.
    for (const building of this.board.troops) {
      if (building === unit || building.hp <= 0) continue;
      if (pathOptions.ignoreObstacleIds?.includes(building.id)) continue;
      if (!obstacleBlocksMovementForUnit(building, unit || { team: -1, stats: { movementType } })) continue;
      if (building.isPhysicalObstacle) {
        if (distanceToCollisionCapsule({ x, y }, building) < radius + 0.5) return true;
        continue;
      }
      if (!building.stats?.isBuilding || building.stats?.mobileBuilding) continue;
      const buildingRadius = building.collisionRadius || RADIUS_PER_SIZE;
      if (Math.hypot(building.x - x, building.y - y) < buildingRadius + radius + 0.5)
        return true;
    }
    for (const terrain of this.board.terrains) {
      if (terrain.type === 'rock') {
        if (Math.hypot(terrain.x - x, terrain.y - y) < terrain.r + radius) return true;
        continue;
      }
      const nearestX = Math.max(terrain.x, Math.min(x, terrain.x + terrain.w));
      const nearestY = Math.max(terrain.y, Math.min(y, terrain.y + terrain.h));
      if (Math.hypot(x - nearestX, y - nearestY) < radius) return true;
    }
    return false;
  }
  isBlockedByTroop(x, y, radius = 20, ignored = null, movementType = 'ground', mover = null) {
    const isIgnored = (t) => {
      if (!ignored) return false;
      if (Array.isArray(ignored)) return ignored.includes(t);
      return t === ignored;
    };
    return this.board.troops.some(
      (t) =>
        !isIgnored(t) &&
        !t.burrowed &&
        t.hp > 0 &&
        unitsShareCollisionPlane(mover || { stats: { movementType } }, t) &&
        Math.hypot(t.x - x, t.y - y) < radius + t.collisionRadius,
    );
  }
  isOnBridge(x, y) {
    return this.board.bridges.some(
      (bridge) =>
        x >= bridge.x && x <= bridge.x + bridge.w && y >= bridge.y && y <= bridge.y + bridge.h,
    ) || this.isOnCentralSmallBridge(x, y);
  }
  isInsideEnemyInhibitionRange(team, x, y, unitRadius = 0) {
    const structures = [...this.board.turrets, ...this.board.towers];
    return structures.some(
      (structure) =>
        structure.team !== team &&
        structure.hp > 0 &&
        Math.hypot(structure.x - x, structure.y - y) <=
          structure.attackRange * structure.inhibitionRangeMultiplier + structure.radius + unitRadius,
    );
  }
};
