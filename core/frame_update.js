import { applyResistance } from '../combat/units/damage.js';
import { collisionRadiusOf } from '../combat/units/stats.js';
import { MOVEMENT_CONTROL_EFFECT_TYPES } from '../combat/effects/catalog.js';
import { GAME_PARAMS } from '../stats/constants/index.js';

export const FrameUpdateSystem = (Base) => class FrameUpdateSystem extends Base {
  update(dt) {
    if (this.phase === 'menu' || this.phase === 'loading') return;
    if (this.phase === 'draft') {
      this.draft.tick(dt);
      return;
    }
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    const completedAttackProjectiles = [];
    for (const animation of this.board.attackAnimations) {
      animation.elapsed += dt;
      if ((animation.basicAttackResolution || typeof animation.onProjectileImpact === 'function') &&
        animation.elapsed >= (animation.delaySeconds || 0) + animation.duration)
        completedAttackProjectiles.push(animation);
    }
    for (const animation of completedAttackProjectiles) {
      if (typeof animation.onProjectileImpact === 'function') animation.onProjectileImpact();
      else this.resolveBasicAttackProjectile(animation);
    }
    this.board.attackAnimations = this.board.attackAnimations.filter(
      (animation) => animation.elapsed < (animation.delaySeconds || 0) + animation.duration,
    );
    this.board.impacts = this.board.impacts
      .map((impact) => ({ ...impact, remainingSeconds: impact.remainingSeconds - dt }))
      .filter((impact) => impact.remainingSeconds > 0);
    this.board.visualZones = (this.board.visualZones || []).map((zone) => Number.isFinite(zone.remainingSeconds)
      ? { ...zone, remainingSeconds: zone.remainingSeconds - dt }
      : zone).filter((zone) => !Number.isFinite(zone.remainingSeconds) || zone.remainingSeconds > 0);
    const activeAreaEffects = [];
    const completedAreaEffects = [];
    for (const effect of this.board.areaEffects) {
      const updated = { ...effect, remainingSeconds: effect.remainingSeconds - dt };
      if (updated.remainingSeconds > 0) activeAreaEffects.push(updated);
      else completedAreaEffects.push(updated);
    }
    this.board.areaEffects = activeAreaEffects;
    for (const effect of activeAreaEffects) {
      if (!effect.abilityId || !effect.caster) continue;
      this.applyHeroHook(effect.caster, 'onAreaEffectFrame', effect, dt);
    }
    for (const effect of completedAreaEffects) {
      if (!effect.abilityId || !effect.caster) continue;
      this.applyHeroHook(effect.caster, 'onAreaEffectVisualComplete', effect);
    }
    const moveStep = 280 * dt;
    const movedThisFrame = new Set();
    const voluntaryMovementCosts = new Map();
    const completedDashLandings = [];
    const movementStartPositions = new Map(
      this.board.troops.map((troop) => [troop, { x: troop.x, y: troop.y }]),
    );
    for (const troop of this.board.troops) {
      const focusBeforeFrame = troop.focus;
      const momentumBeforeFrame = troop.momentumDisplacementActive;
      const knockbackBeforeFrame = Boolean(troop.knockbackWaypoints?.length);
      troop.tickTimedEffects(dt);
      if (troop.wanderer && troop.effects.some((effect) => MOVEMENT_CONTROL_EFFECT_TYPES.includes(effect.type)))
        troop.waypoints = [];
      if (this.applyHeroHook(troop, 'onFrameUpdate', moveStep, dt) === true) {
        if (troop.isMoving() || troop.detonateOnArrival) movedThisFrame.add(troop);
        if (troop.resolveUnitCollisionsOnStop && !troop.isMoving()) completedDashLandings.push(troop);
        if (troop.automaticMovement && !momentumBeforeFrame && !knockbackBeforeFrame) {
          const start = movementStartPositions.get(troop);
          if (start) voluntaryMovementCosts.set(troop,
            this.movementCostForSegment(troop, start, troop, false) / Math.max(0.01, troop.movementSpeedMultiplier));
        }
        if (!focusBeforeFrame && troop.focus && troop.automaticMovement && troop.turnACFocusSpendBefore === null)
          troop.turnACFocusSpendBefore = Math.min(troop.automaticMovement.startingBudget,
            troop.automaticMovement.actualSpend + (voluntaryMovementCosts.get(troop) || 0));
        continue;
      }
      if (!troop.burrowed && troop.isMoving()) {
        troop.updateMovement(
          moveStep * troop.movementSpeedMultiplier * this.centralTerrainSpeedMultiplier(troop.x, troop.y, troop),
        );
        if (troop.isVortexEvacuating && !this.isOnCentralPassage(troop.x, troop.y))
          troop.isVortexEvacuating = false;
        movedThisFrame.add(troop);
        if (troop.wanderer) continue;
        if (troop.dashingTo) {
          if (!troop.isMoving()) {
            const target = troop.dashingTo;
            const enemies = this.targetsFor(troop);
            troop.focus =
              enemies.includes(target) && troop.attackDistanceTo(target) <= troop.attackRangeAgainst(target)
                ? target
                : null;
            troop.dashingTo = null;
            if (!troop.focus) troop.updateFocus(enemies);
          }
        } else {
          if (troop.automaticMovement && !momentumBeforeFrame && !knockbackBeforeFrame) {
            const start = movementStartPositions.get(troop);
            if (start) voluntaryMovementCosts.set(troop,
              this.movementCostForSegment(troop, start, troop, false) / Math.max(0.01, troop.movementSpeedMultiplier));
          }
          troop.updateFocus(this.targetsFor(troop));
          if (!focusBeforeFrame && troop.focus && troop.automaticMovement && troop.turnACFocusSpendBefore === null)
            troop.turnACFocusSpendBefore = Math.min(troop.automaticMovement.startingBudget,
              troop.automaticMovement.actualSpend + (voluntaryMovementCosts.get(troop) || 0));
        }
      }
      if (troop.resolveUnitCollisionsOnStop && !troop.isMoving()) completedDashLandings.push(troop);
    }
    const positionsBeforeCollision = new Map(
      this.board.troops.map((troop) => [troop, { x: troop.x, y: troop.y }]),
    );
    let hardBlockedMovers = new Set();
    try {
      hardBlockedMovers = this.resolveMovementCollisions(movedThisFrame, movementStartPositions) || hardBlockedMovers;
    } catch (error) {
      this.recordMovementDiagnostic('movement-collision-exception', null, { error: String(error?.stack || error) });
      console.error('Movement collision resolution failed:', error);
    }
    for (const troop of completedDashLandings) {
      troop.ignoreUnitCollisions = false;
      troop.ignoreObstaclesDuringDash = false;
      troop.resolveUnitCollisionsOnStop = false;
      if (this.isBlockedByTerrain(troop.x, troop.y, troop.collisionRadius, troop.stats.movementType || 'ground', troop)) {
        const landingPosition = this.findNearestTerrainPosition(troop);
        if (landingPosition) {
          troop.x = landingPosition.x;
          troop.y = landingPosition.y;
        } else {
          this.recordMovementDiagnostic('dash-no-valid-terrain-landing', troop, { x: troop.x, y: troop.y });
        }
      }
      const landing = this.resolveDeploymentPushes([troop], {
        timeLimitMs: GAME_PARAMS.deployment.manualPushBudgetMs,
      });
      if (!landing.success)
        this.recordMovementDiagnostic('phase-displacement-landing-unresolved', troop, {
          reason: landing.reason,
          timeoutMs: GAME_PARAMS.deployment.manualPushBudgetMs,
        });
      this.applyHeroHook(troop, 'onDashComplete');
    }
    this.notifyHeroHooks('onPostMovementFrame', movementStartPositions);
    for (const fairy of this.jungleWanderers?.aliveCreatures || []) {
      const intended = positionsBeforeCollision.get(fairy);
      if (!intended || Math.hypot(fairy.x - intended.x, fairy.y - intended.y) <= 0.5) continue;
      fairy.waypoints = Math.hypot(intended.x - (movementStartPositions.get(fairy)?.x ?? intended.x), intended.y - (movementStartPositions.get(fairy)?.y ?? intended.y)) > 0.5
        ? [intended]
        : [];
    }
    this.updateJungleRewardZones?.();
    for (const unit of this.board.troops) {
      const wasMomentumDisplacement = unit.momentumDisplacementActive;
      if (hardBlockedMovers.has(unit) && unit.momentumDisplacementActive) {
        unit.momentumWaypoints = null;
        unit.momentumDisplacementActive = false;
      }
      const start = movementStartPositions.get(unit);
      if (start && !wasMomentumDisplacement) {
        unit.recordMovement(unit.x - start.x, unit.y - start.y);
      }
      if (unit.momentumDisplacementActive && !unit.momentumWaypoints?.length)
        unit.momentumDisplacementActive = false;
    }
    for (const unit of movedThisFrame) {
      const automaticMovement = unit.automaticMovement;
      if (!automaticMovement) continue;
      if (!unit.knockbackWaypoints?.length) {
        const start = movementStartPositions.get(unit);
        if (start) {
          const physicalCost = this.movementCostForSegment(unit, start, unit, false);
          automaticMovement.actualSpend += physicalCost / Math.max(0.01, unit.movementSpeedMultiplier);
        }
      }
      if (hardBlockedMovers.has(unit)) {
        const refunded = Math.max(0, automaticMovement.plannedSpend - automaticMovement.actualSpend);
        unit.movementRemaining = Math.min(
          automaticMovement.startingBudget,
          unit.movementRemaining + refunded,
        );
        unit.waypoints = [];
        unit.automaticMovement = null;
        this.recordMovementDiagnostic('automatic-movement-hard-block', unit, {
          frameStartPosition: movementStartPositions.get(unit) || null,
          resolvedPosition: { x: Number(unit.x.toFixed(2)), y: Number(unit.y.toFixed(2)) },
          nextWaypoint: unit.waypoints?.[0] || null,
          waypointsRemaining: unit.waypoints?.length || 0,
          movementAttempt: {
            startingBudget: Number(automaticMovement.startingBudget.toFixed(2)),
            plannedSpend: Number(automaticMovement.plannedSpend.toFixed(2)),
            actualSpend: Number(automaticMovement.actualSpend.toFixed(2)),
          },
          refundedMovement: Number(refunded.toFixed(2)),
          physicalMovement: Number(automaticMovement.actualSpend.toFixed(2)),
          causes: unit.movementBlockStatus?.causes || [],
          blockStatus: unit.movementBlockStatus || null,
        });
      } else if (!unit.isMoving()) {
        unit.automaticMovement = null;
      }
    }
    this.startNextBeginningMovement();
    for (let i = this.board.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.board.projectiles[i];
      if (this.applyHeroHook(projectile.caster, 'onProjectileFrame', projectile, dt) === true) continue;
      const projectileTarget = projectile.targetUnit || projectile.targetPoint || projectile.to;
      const projectileDistance = projectileTarget
        ? Math.max(0,
          Math.hypot(projectileTarget.x - projectile.from.x, projectileTarget.y - projectile.from.y) -
          collisionRadiusOf(projectile.caster || projectile.source) - collisionRadiusOf(projectile.targetUnit || projectile.to))
        : 0;
      const projectileSpeed = projectile.speed || GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond;
      projectile.progress += projectileDistance > 0 ? projectileSpeed * dt / projectileDistance : 1;
      if (projectile.progress >= 1) {
        if (projectile.to && projectile.to.hp > 0 && !projectile.to.burrowed) {
          const raw = projectile.damage / 2;
          const armor = projectile.to.armor ?? projectile.to.stats?.armor ?? 0;
          const magicResist = projectile.to.magicResist ?? projectile.to.stats?.magicResist ?? 0;
          const physicalDamage = Math.round(applyResistance(raw, armor, 'physical'));
          const magicDamage = Math.round(applyResistance(raw, magicResist, 'magic'));
          if (projectile.to.takeDamage) {
            this.applyDamage(projectile.to, physicalDamage + magicDamage, projectile.source, {
              ranged: true,
              damageType: 'mixed',
              mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, (physicalDamage + magicDamage) / (2 * raw))) : 1,
            });
          } else {
            projectile.to.hp -= physicalDamage + magicDamage;
          }
        } else if (projectile.abilityId) {
          const ability = this.abilities[projectile.abilityId];
          if (projectile.targetUnit) {
            if (projectile.targetUnit.hp > 0 && !projectile.targetUnit.burrowed) {
              const dealt = this.applyAbilityToTarget(ability, projectile.caster, projectile.targetUnit);
              this.notifyHeroHooks('onAbilityProjectileHitGlobal', projectile.caster, projectile.targetUnit, dealt, ability, {
                ...projectile,
                maxRange: ability.castRange ?? ability.range,
              });
            }
          } else if (ability?.fieldEffects?.length) {
            this.board.zones.push({
              abilityId: ability.id,
              caster: projectile.caster,
              team: projectile.caster.team,
              x: projectile.targetPoint.x,
              y: projectile.targetPoint.y,
              radius: ability.radius,
              remainingTurns: ability.duration,
              effects: ability.fieldEffects,
              visual: ability.fieldVisual,
            });
            this.applyAbilityArea(
              ability,
              projectile.caster,
              projectile.targetPoint.x,
              projectile.targetPoint.y,
            );
          } else {
            this.applyAbilityArea(
              ability,
              projectile.caster,
              projectile.targetPoint.x,
              projectile.targetPoint.y,
            );
          }
        }
        this.board.projectiles.splice(i, 1);
      }
    }
    this.board.removeDefeated();
    this.resolveStructureOutcomes();
    if (this.neutralDragon?.alive) {
      this.neutralDragon.selectFocus(0);
      this.neutralDragon.selectFocus(1);
    }
    this.completeEndTurnAfterAnimations?.();
  }
};
