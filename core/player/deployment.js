import { GAME_PARAMS } from '../../stats/constants/index.js';
import { RADIUS_PER_SIZE } from '../../combat/units/stats.js';
import { unitsShareCollisionPlane } from '../../combat/units/movement_mode.js';
import { Troop } from '../../combat/units/troop.js';
import { applyAcademyUpgrades } from '../../academy/academy.js';
import { planDeploymentPushes, resolveDeploymentPushes, resolveMovementCollisions, canMoveSegment } from '../movement/pathfinding.js';
import { deploymentCompanionPositions } from './deployment_formation.js';

export const DeploymentSystem = (Base) => class DeploymentSystem extends Base {
  requiresBuildingBridgeClearance(stats) {
    return Boolean(stats?.isBuilding && (stats.isPlayableHero || stats.countsAsHero || stats.bridgeClearanceRequired));
  }
  applyDeploymentStun(troop) {
    troop.addEffect({
      id: `deployment-stun-${troop.id}`,
      type: 'stun',
      displayLabel: 'Deployment stun',
      remainingTurns: GAME_PARAMS.deployment.stunDurationTurns,
    });
  }
  academyStatsForDeployment(baseStats, team) {
    if (!baseStats) return baseStats;
    const player = this.players[team];
    const progress = player?.academyProgress(baseStats.id);
    if (!progress?.upgradeIds.length) return baseStats;
    return applyAcademyUpgrades(baseStats, progress.upgradeIds);
  }
  addTroop(troop, { resolve = true, registerWithPlayer = true, deploymentStun = false, directBuildingPlacement = false } = {}) {
    if (deploymentStun) this.applyDeploymentStun(troop);
    if (this.requiresBuildingBridgeClearance(troop.stats) && this.isBuildingPlacementNearBridge(troop.x, troop.y, troop.collisionRadius)) {
      if (directBuildingPlacement || !resolve || !this.ensureBuildingBridgeClearance(troop)) return null;
    }
    if (resolve) {
      let resolution = planDeploymentPushes(this, [troop], {
        timeLimitMs: GAME_PARAMS.deployment.summonPushBudgetMs,
      });
      if (resolution.success && this.requiresBuildingBridgeClearance(troop.stats)) {
        const plannedPosition = resolution.positions.get(troop) || troop;
        if (this.isBuildingPlacementNearBridge(plannedPosition.x, plannedPosition.y, troop.collisionRadius))
          resolution = { ...resolution, success: false, reason: 'bridge-clearance' };
      }
      if (resolution.success) {
        for (const [unit, position] of resolution.positions) {
          unit.x = position.x;
          unit.y = position.y;
        }
      }
      if (!resolution.success) {
        if (directBuildingPlacement) return null;
        const requestedPosition = { x: troop.x, y: troop.y };
        const fallback = this.findNearbyFreeSpawnPosition(
          troop,
          GAME_PARAMS.deployment.summonFallbackBudgetMs,
        );
        if (fallback) {
          troop.x = fallback.x;
          troop.y = fallback.y;
          this.recordMovementDiagnostic('summon-displacement-fallback', troop, {
            reason: resolution.reason,
            requestedX: Math.round(requestedPosition.x),
            requestedY: Math.round(requestedPosition.y),
            fallbackX: Math.round(fallback.x),
            fallbackY: Math.round(fallback.y),
          });
        } else {
          if (this.requiresBuildingBridgeClearance(troop.stats) && this.isBuildingPlacementNearBridge(troop.x, troop.y, troop.collisionRadius))
            return null;
          this.recordMovementDiagnostic('summon-fallback-no-free-position', troop, {
            reason: resolution.reason,
            x: Math.round(troop.x),
            y: Math.round(troop.y),
          });
        }
      }
    }
    this.board.addTroop(troop);
    const player = this.players[troop.team];
    if (registerWithPlayer && player && !player.units.includes(troop)) player.units.push(troop);
    const persistentArmor = player?.zvenkoPermanentArmor?.[troop.stats.id] || 0;
    if (persistentArmor > 0 && !troop.effects.some((effect) => effect.id === `zvenko-permanent-armor-${troop.stats.id}`))
      troop.addEffect({
        id: `zvenko-permanent-armor-${troop.stats.id}`, type: 'defense', category: 'buff',
        displayLabel: 'Armure permanente', armor: persistentArmor, activeUntilRemoved: true,
        iconUrl: player.zvenkoPermanentArmorIcons?.[troop.stats.id],
        sourceActionType: 'zvenko_tracteur_du_peuple',
      });
    if (registerWithPlayer) this.applyHeroHook(troop, 'onDeployed');
    return troop;
  }
  deploy(card, x, y) {
    if (this.phase !== 'battle') return false;
    if (this.winner !== null) return false;
    const player = this.activePlayer();
    if (player.ink < card.inkCost) {
      this.message = 'Not enough Ink';
      return false;
    }
    const stats = this.academyStatsForDeployment(this.stats[card.troopId], player.team);
    const plan = this.getDeploymentPlan(card, x, y, player.team);
    if (!plan.valid) {
      this.message = plan.message;
      return false;
    }
    const positions = plan.positions;
    const squadSize = positions.length;
    const squadId = squadSize > 1 ? `${player.team}-${this.squadCounter}` : null;
    const troops = positions.map((position) => {
      const troop = new Troop(stats, player.team, position.x, position.y);
      troop.directCardDeployment = true;
      troop.deploymentCardId = card.troopId;
      if (squadId) troop.squadId = squadId;
      this.applyDeploymentStun(troop);
      return troop;
    });
    const displacementPlan = this.planDeploymentPushes(troops, {
      timeLimitMs: GAME_PARAMS.deployment.manualPushBudgetMs,
    });
    if (!displacementPlan.success) {
      this.recordMovementDiagnostic('deployment-displacement-rejected', troops[0], {
        reason: displacementPlan.reason,
        timeoutMs: GAME_PARAMS.deployment.manualPushBudgetMs,
      });
      this.message = displacementPlan.reason === 'timeout'
        ? `Deployment cancelled: displacement resolution exceeded ${GAME_PARAMS.deployment.manualPushBudgetMs / 1000} seconds`
        : 'Deployment cancelled: no valid displacement solution';
      return false;
    }
    if (this.requiresBuildingBridgeClearance(stats) && troops.some((troop) => {
      const position = displacementPlan.positions.get(troop) || troop;
      return this.isBuildingPlacementNearBridge(position.x, position.y, troop.collisionRadius);
    })) {
      this.message = 'Invalid deployment: building is on or too close to a bridge';
      return false;
    }
    // A card deployment is one event even when it creates a multi-unit squad.
    if (squadId) this.squadCounter += 1;
    this.history.deployment(troops[0]);
    player.ink -= card.inkCost;
    player.heroHand.play(card);
    const queuedEffects = player.consumeDeploymentEffects(card.troopId);
    for (const troop of troops) {
      for (const effect of queuedEffects) {
        troop.addEffect({ ...effect, id: `${effect.id}-${troop.id}` });
      }
    }
    for (const troop of troops) this.addTroop(troop, { resolve: false });
    for (const [unit, position] of displacementPlan.positions) {
      unit.x = position.x;
      unit.y = position.y;
    }
    this.message =
      squadSize > 1
        ? `${stats.name} deployed (${squadSize} units)`
        : `${troops[0].stats.name} deployed`;
    return true;
  }
  collisionRadiusForStats(stats) {
    const size = stats.size ?? (stats.isDrone || stats.isMinion || stats.isSummon ? 0.5 : 1);
    return RADIUS_PER_SIZE * size;
  }
  isBuildingPlacementNearBridge(x, y, radius = 0) {
    const clearance = GAME_PARAMS.deployment.buildingBridgeClearance;
    if (!(clearance > 0)) return false;
    const centralBridges = this.board.centralHazard?.phase === 'vortex'
      ? []
      : (this.board.centralHazard?.smallBridges || []);
    return [...this.board.bridges, ...centralBridges].some((bridge) => {
      const dx = Math.max(bridge.x - x, 0, x - (bridge.x + bridge.w));
      const dy = Math.max(bridge.y - y, 0, y - (bridge.y + bridge.h));
      return Math.hypot(dx, dy) < clearance + radius;
    });
  }
  ensureBuildingBridgeClearance(troop, timeLimitMs = GAME_PARAMS.deployment.summonFallbackBudgetMs) {
    if (!this.requiresBuildingBridgeClearance(troop.stats) || !this.isBuildingPlacementNearBridge(troop.x, troop.y, troop.collisionRadius)) return true;
    const requestedPosition = { x: troop.x, y: troop.y };
    const fallback = this.findNearbyFreeSpawnPosition(troop, timeLimitMs);
    if (!fallback) {
      this.recordMovementDiagnostic('summoned-building-bridge-placement-rejected', troop, {
        requestedX: Math.round(requestedPosition.x),
        requestedY: Math.round(requestedPosition.y),
        bridgeClearance: GAME_PARAMS.deployment.buildingBridgeClearance,
      });
      return false;
    }
    troop.x = fallback.x;
    troop.y = fallback.y;
    this.recordMovementDiagnostic('summoned-building-moved-from-bridge-clearance', troop, {
      requestedX: Math.round(requestedPosition.x),
      requestedY: Math.round(requestedPosition.y),
      fallbackX: Math.round(fallback.x),
      fallbackY: Math.round(fallback.y),
      bridgeClearance: GAME_PARAMS.deployment.buildingBridgeClearance,
    });
    return true;
  }
  findPlacementPosition(team, x, y, stats, occupied = [], respectInhibition = true) {
    const radius = this.collisionRadiusForStats(stats);
    if (this.getPlacementFailureReasons(team, x, y, stats, occupied, respectInhibition).length) return null;
    return { x, y, radius };
  }
  planDirectBuildingPlacement(team, x, y, stats, { respectInhibition = true } = {}) {
    const position = this.findPlacementPosition(team, x, y, stats, [], respectInhibition);
    if (!position) return { valid: false, position: null, reason: 'invalid terrain or bridge clearance' };
    const probe = new Troop(stats, team, position.x, position.y);
    const plan = planDeploymentPushes(this, [probe], { timeLimitMs: GAME_PARAMS.deployment.manualPushBudgetMs });
    if (!plan.success) return { valid: false, position: null, reason: plan.reason || 'no displacement solution' };
    const resolved = plan.positions.get(probe) || probe;
    if (this.requiresBuildingBridgeClearance(stats) &&
      this.isBuildingPlacementNearBridge(resolved.x, resolved.y, probe.collisionRadius))
      return { valid: false, position: null, reason: 'bridge clearance' };
    return { valid: true, position: { x: position.x, y: position.y, radius: position.radius }, reason: null };
  }
  getPlacementFailureReasons(team, x, y, stats, occupied = [], respectInhibition = true, ignoreUnit = null, radiusOverride = null) {
    const radius = Number.isFinite(radiusOverride) ? radiusOverride : this.collisionRadiusForStats(stats);
    const movementType = stats.movementType || 'ground';
    const reasons = [];
    if (
      x < radius || x > this.board.width - radius ||
      y < radius || y > this.board.height - radius
    ) reasons.push('outside the arena');
    const overlapsDragon = this.neutralDragon?.alive &&
      Math.hypot(this.neutralDragon.x - x, this.neutralDragon.y - y) < this.neutralDragon.collisionRadius + radius;
    if (overlapsDragon) reasons.push('overlaps the neutral dragon');
    else if (this.isBlockedByTerrain(x, y, radius, movementType)) reasons.push('blocked by a fixed obstacle');
    if (this.requiresBuildingBridgeClearance(stats) && this.isBuildingPlacementNearBridge(x, y, radius))
      reasons.push('building is on or too close to a bridge');
    if (respectInhibition && this.isInsideEnemyInhibitionRange(team, x, y, radius))
      reasons.push('inside an enemy structure inhibition range');

    const placementMovementUnit = { stats };
    const fixedTroops = this.board.troops
      .filter((troop) => troop !== ignoreUnit && troop.hp > 0 && !troop.burrowed && troop.stats.isBuilding &&
        unitsShareCollisionPlane(placementMovementUnit, troop))
      .map((troop) => ({ x: troop.x, y: troop.y, radius: troop.collisionRadius }));
    const blockers = [...occupied, ...fixedTroops];
    if (blockers.some((other) => Math.hypot(x - other.x, y - other.y) < radius + other.radius))
      reasons.push('overlaps a fixed building or another unit in the deployment group');
    return reasons;
  }
  getDeploymentPlan(card, x, y, team = this.turns.currentTeam) {
    const stats = this.stats[card?.troopId];
    if (!stats) return { valid: false, positions: [], message: 'Unknown hero card' };
    const squadSize = stats.squadSize || 1;
    const radius = this.collisionRadiusForStats(stats);
    const formationRadius = Math.max(20, radius * 2.25);
    const points = Array.from({ length: squadSize }, (_, index) => {
      if (index === 0) return { x, y };
      const angle = (Math.PI * 2 * (index - 1)) / (squadSize - 1);
      return { x: x + Math.cos(angle) * formationRadius, y: y + Math.sin(angle) * formationRadius };
    });
    const positions = [];
    for (const point of points) {
      const placement = this.findPlacementPosition(team, point.x, point.y, stats, positions);
      if (!placement) {
        const reasons = this.getPlacementFailureReasons(team, point.x, point.y, stats, positions);
        return {
          valid: false,
          positions: [...positions, { x: point.x, y: point.y, radius }],
          message: `Invalid deployment: ${reasons.join('; ')}`,
        };
      }
      positions.push(placement);
    }
    const previewPositions = [
      ...positions.map((position) => ({ ...position, troopId: card.troopId })),
      ...deploymentCompanionPositions(stats, x, y, team),
    ];
    return { valid: true, positions, previewPositions, message: '' };
  }
  findFreeSpawnPosition(team, x, y, stats, occupied = []) {
    return this.findPlacementPosition(team, x, y, stats, occupied, false);
  }
  findNearbyFreeSpawnPosition(troop, timeLimitMs = GAME_PARAMS.deployment.summonFallbackBudgetMs) {
    const deadline = (globalThis.performance?.now?.() ?? Date.now()) + timeLimitMs;
    const radius = troop.collisionRadius;
    const movementType = troop.stats.movementType || 'ground';
    const occupied = this.board.troops
      .filter((other) => other !== troop && other.hp > 0 && !other.burrowed &&
        (other.stats.movementType || 'ground') === movementType)
      .map((other) => ({ x: other.x, y: other.y, radius: other.collisionRadius }));
    const isFree = (x, y) => {
      if ((globalThis.performance?.now?.() ?? Date.now()) >= deadline) return false;
      return this.getPlacementFailureReasons(
        troop.team, x, y, troop.stats, occupied, false, troop, troop.collisionRadius,
      ).length === 0;
    };
    if (isFree(troop.x, troop.y)) return { x: troop.x, y: troop.y };

    const origin = { x: troop.x, y: troop.y };
    const spacing = Math.max(10, Math.min(20, radius * 1.25));
    const maxRadius = GAME_PARAMS.arena.tileSize * 6;
    const initialCandidates = [origin];
    for (let index = 0; index < GAME_PARAMS.deployment.summonFallbackInitialFailures - 1; index++) {
      const angle = (index * Math.PI * 2) / Math.max(1, GAME_PARAMS.deployment.summonFallbackInitialFailures - 1);
      initialCandidates.push({
        x: origin.x + Math.cos(angle) * spacing,
        y: origin.y + Math.sin(angle) * spacing,
      });
    }
    for (const candidate of initialCandidates) {
      if (isFree(candidate.x, candidate.y)) return candidate;
    }
    // Once the spawn point and two immediate alternatives fail, expand a
    // deterministic spiral. Every fallback is terrain-valid and overlaps no
    // existing unit, so this path never displaces the board.
    for (let distance = spacing; distance <= maxRadius; distance += spacing) {
      const count = Math.max(12, Math.ceil((Math.PI * 2 * distance) / spacing));
      for (let index = 0; index < count; index++) {
        if ((globalThis.performance?.now?.() ?? Date.now()) >= deadline) return null;
        const angle = (index * Math.PI * 2) / count;
        const candidate = {
          x: origin.x + Math.cos(angle) * distance,
          y: origin.y + Math.sin(angle) * distance,
        };
        if (isFree(candidate.x, candidate.y)) return candidate;
      }
    }
    return null;
  }
  findNearestTerrainPosition(troop, origin = troop) {
    const radius = troop.collisionRadius;
    const movementType = troop.stats.movementType || 'ground';
    const isTerrainFree = (x, y) =>
      x >= radius && x <= this.board.width - radius &&
      y >= radius && y <= this.board.height - radius &&
      !this.isBlockedByTerrain(x, y, radius, movementType, troop);
    if (isTerrainFree(origin.x, origin.y)) return { x: origin.x, y: origin.y };
    const spacing = Math.max(5, Math.min(14, radius * 0.5));
    const maxDistance = Math.hypot(this.board.width, this.board.height);
    for (let distance = spacing; distance <= maxDistance; distance += spacing) {
      const sampleCount = Math.max(12, Math.ceil(Math.PI * 2 * distance / spacing));
      for (let index = 0; index < sampleCount; index++) {
        const angle = index * Math.PI * 2 / sampleCount;
        const x = origin.x + Math.cos(angle) * distance;
        const y = origin.y + Math.sin(angle) * distance;
        if (isTerrainFree(x, y)) return { x, y };
      }
    }
    return null;
  }
  planDeploymentPushes(deployed = [], options = {}) {
    try {
      return planDeploymentPushes(this, deployed, options);
    } catch (error) {
      this.recordMovementDiagnostic('deployment-push-exception', deployed[0] || null, { error: String(error?.stack || error) });
      console.error('Deployment push resolution failed:', error);
      return { success: false, reason: 'exception', positions: new Map() };
    }
  }
  resolveDeploymentPushes(deployed = [], options = {}) {
    const plan = this.planDeploymentPushes(deployed, options);
    if (!plan.success) return plan;
    for (const [unit, position] of plan.positions) {
      unit.x = position.x;
      unit.y = position.y;
    }
    return plan;
  }
  reconcileUnitSizeChange(unit, {
    pushBudgetMs = GAME_PARAMS.deployment.manualPushBudgetMs,
    fallbackBudgetMs = GAME_PARAMS.deployment.summonFallbackBudgetMs,
  } = {}) {
    const push = this.resolveDeploymentPushes([unit], { timeLimitMs: pushBudgetMs });
    const terrainClear = unit.x >= unit.collisionRadius && unit.x <= this.board.width - unit.collisionRadius &&
      unit.y >= unit.collisionRadius && unit.y <= this.board.height - unit.collisionRadius &&
      !this.isBlockedByTerrain(
        unit.x, unit.y, unit.collisionRadius, unit.stats.movementType || 'ground', unit,
      );
    if (push.success && terrainClear) return { success: true, mode: 'deployment-push' };
    const failureReason = terrainClear ? push.reason : 'expanded collision radius overlaps fixed terrain';

    const fallback = this.findNearbyFreeSpawnPosition(unit, fallbackBudgetMs);
    if (fallback) {
      const previous = { x: unit.x, y: unit.y };
      unit.x = fallback.x;
      unit.y = fallback.y;
      this.recordMovementDiagnostic('size-change-repositioned', unit, {
        reason: failureReason,
        previousPosition: previous,
        resolvedPosition: fallback,
        collisionRadius: unit.collisionRadius,
      });
      return { success: true, mode: 'nearby-free-position' };
    }

    const terrainPosition = this.findNearestTerrainPosition(unit);
    if (terrainPosition) {
      const previous = { x: unit.x, y: unit.y };
      unit.x = terrainPosition.x;
      unit.y = terrainPosition.y;
      this.recordMovementDiagnostic('size-change-terrain-repositioned', unit, {
        reason: failureReason,
        previousPosition: previous,
        resolvedPosition: terrainPosition,
        collisionRadius: unit.collisionRadius,
      });
      return { success: true, mode: 'nearest-terrain-position' };
    }

    this.recordMovementDiagnostic('size-change-reposition-failed', unit, {
      reason: failureReason,
      collisionRadius: unit.collisionRadius,
    });
    return { success: false, reason: failureReason || 'no-valid-position' };
  }
  resolveMovementCollisions(movedThisFrame, startPositions) {
    return resolveMovementCollisions(this, movedThisFrame, startPositions);
  }
  canMoveSegment(...args) { return canMoveSegment(this, ...args); }

};
