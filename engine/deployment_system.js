import { GAME_PARAMS } from '../data/game_parameters.js';
import { RADIUS_PER_SIZE } from '../units/stats.js';
import { Troop } from '../units/troop.js';
import { academyUpgradeById } from '../data/academy_upgrades.js';
import { planDeploymentPushes, resolveDeploymentPushes, resolveMovementCollisions, canMoveSegment } from './movement.js';

export const DeploymentSystem = (Base) => class DeploymentSystem extends Base {
  academyStatsForDeployment(baseStats, team) {
    if (!baseStats) return baseStats;
    const player = this.players[team];
    const progress = player?.academyProgress(baseStats.id);
    if (!progress?.upgradeIds.length) return baseStats;

    const modifiers = {
      hpPercent: 0,
      atkPercent: 0,
      aptPercent: 0,
      movementPercent: 0,
      magicPenPercent: 0,
      passiveAptMultiplier: 1,
      armorFromAptRatio: 0,
      upgradeIds: [...progress.upgradeIds],
    };
    for (const id of progress.upgradeIds) {
      const upgrade = academyUpgradeById(id);
      if (!upgrade) continue;
      const bonus = upgrade.modifiers;
      modifiers.hpPercent += bonus.hpPercent || 0;
      modifiers.atkPercent += bonus.atkPercent || 0;
      modifiers.aptPercent += bonus.aptPercent || 0;
      modifiers.movementPercent += bonus.movementPercent || 0;
      modifiers.magicPenPercent += bonus.magicPenPercent || 0;
      modifiers.passiveAptMultiplier *= bonus.passiveAptMultiplier || 1;
      modifiers.armorFromAptRatio += bonus.armorFromAptRatio || 0;
    }

    const stats = Object.assign(Object.create(Object.getPrototypeOf(baseStats)), baseStats);
    stats.hp *= 1 + modifiers.hpPercent;
    stats.atk *= 1 + modifiers.atkPercent;
    stats.apt *= 1 + modifiers.aptPercent;
    stats.movement *= 1 + modifiers.movementPercent;
    stats.magicPenPercent = (stats.magicPenPercent || 0) + modifiers.magicPenPercent;
    stats.academyModifiers = modifiers;
    return stats;
  }
  addTroop(troop, { resolve = true } = {}) {
    if (resolve) {
      const resolution = this.resolveDeploymentPushes([troop], {
        timeLimitMs: GAME_PARAMS.deployment.summonPushBudgetMs,
      });
      if (!resolution.success) {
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
    if (player && !player.units.includes(troop)) player.units.push(troop);
    return troop;
  }
  deploy(card, x, y) {
    if (this.phase !== 'battle') return false;
    if (this.winner !== null) return false;
    const player = this.activePlayer();
    if (player.elixir < card.elixirCost) {
      this.message = 'Not enough Elixir';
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
      if (squadId) troop.squadId = squadId;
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
    // A card deployment is one event even when it creates a multi-unit squad.
    if (squadId) this.squadCounter += 1;
    this.history.deployment(troops[0]);
    player.elixir -= card.elixirCost;
    player.heroHand.play(card);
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
  findPlacementPosition(team, x, y, stats, occupied = [], respectInhibition = true) {
    const radius = this.collisionRadiusForStats(stats);
    if (this.getPlacementFailureReasons(team, x, y, stats, occupied, respectInhibition).length) return null;
    return { x, y, radius };
  }
  getPlacementFailureReasons(team, x, y, stats, occupied = [], respectInhibition = true) {
    const radius = this.collisionRadiusForStats(stats);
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
    if (respectInhibition && this.isInsideEnemyInhibitionRange(team, x, y, radius))
      reasons.push('inside an enemy structure inhibition range');

    const fixedTroops = this.board.troops
      .filter((troop) => troop.hp > 0 && !troop.burrowed && troop.stats.isBuilding &&
        (troop.stats.movementType || 'ground') === movementType)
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
    return { valid: true, positions, message: '' };
  }
  findFreeSpawnPosition(team, x, y, stats, occupied = []) {
    return this.findPlacementPosition(team, x, y, stats, occupied, false);
  }
  findNearbyFreeSpawnPosition(troop, timeLimitMs = GAME_PARAMS.deployment.summonFallbackBudgetMs) {
    const deadline = (globalThis.performance?.now?.() ?? Date.now()) + timeLimitMs;
    const radius = troop.collisionRadius;
    const movementType = troop.stats.movementType || 'ground';
    const occupied = this.board.troops
      .filter((other) => other.hp > 0 && !other.burrowed &&
        (other.stats.movementType || 'ground') === movementType)
      .map((other) => ({ x: other.x, y: other.y, radius: other.collisionRadius }));
    const isFree = (x, y) => {
      if ((globalThis.performance?.now?.() ?? Date.now()) >= deadline) return false;
      return this.getPlacementFailureReasons(troop.team, x, y, troop.stats, occupied, false).length === 0;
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
  resolveMovementCollisions(movedThisFrame, startPositions) {
    return resolveMovementCollisions(this, movedThisFrame, startPositions);
  }
  canMoveSegment(...args) { return canMoveSegment(this, ...args); }

};
