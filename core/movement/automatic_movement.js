import { GAME_PARAMS } from '../../stats/constants/index.js';
import { isImmobileBuilding } from '../../combat/units/stats.js';
import { clearMovementBlockStatus } from './block_status.js';

export const TurnMovementSystem = (Base) => class TurnMovementSystem extends Base {
  executeBeginningMovement(player, { units = player.units, onComplete = null, applyMomentum = true } = {}) {
    if (applyMomentum) {
      for (const troop of this.board.troops) {
        troop.decayMomentum?.();
        if (troop.hp <= 0 || isImmobileBuilding(troop) || troop.momentumMagnitude <= 0.001) continue;
        troop.momentumWaypoints = [{
          x: troop.x + troop.momentum.x,
          y: troop.y + troop.momentum.y,
        }];
        troop.momentumDisplacementActive = true;
      }
    }
    const movementPriority = (unit) => unit.availableMovement;
    const isVortexEvacuation = (unit) => this.board.centralHazard.phase === 'warning' &&
      !this.isAirUnit(unit) &&
      this.isOnCentralPassage(unit.x, unit.y);
    const distanceToEnemySide = (unit) => unit.team === 0
      ? this.board.width - unit.x
      : unit.x;
    this.beginningMovementQueueComplete = onComplete;
    this.beginningMovementQueue = units
      .filter((unit) => unit && unit.hp > 0 && unit.availableMovement > 0.01)
      .map((unit, order) => ({ unit, order }))
      .sort((a, b) =>
        Number(isVortexEvacuation(b.unit)) - Number(isVortexEvacuation(a.unit)) ||
        movementPriority(b.unit) - movementPriority(a.unit) ||
        distanceToEnemySide(a.unit) - distanceToEnemySide(b.unit) ||
        a.order - b.order,
      )
      .map(({ unit }) => ({ unit }));
    this.startNextBeginningMovement();
  }
  startNextBeginningMovement() {
    if (!this.beginningMovementQueue || this.board.troops.some((troop) => !troop.wanderer && troop.isMoving())) return;
    while (this.beginningMovementQueue.length) {
      const entry = this.beginningMovementQueue.shift();
      const unit = entry.unit;
      if (!unit || unit.hp <= 0 || unit.burrowed || isImmobileBuilding(unit) || unit.isMoving()) continue;
      const isHero = Boolean(this.stats[unit.stats?.id]);
      const budgetMs = isHero
        ? GAME_PARAMS.movement.heroPathfindingBudgetMs
        : GAME_PARAMS.movement.minionPathfindingBudgetMs;
      const deadline = (globalThis.performance?.now?.() ?? Date.now()) + budgetMs;
      const startX = unit.x;
      const startY = unit.y;
      const startMovementRemaining = unit.movementRemaining;
      const startFocus = unit.focus;
      const startFacing = unit.facing;
      const startDetonateOnArrival = unit.detonateOnArrival;
      let waypoints = [];
      const automaticMovementDisabled = unit.effects.some((effect) => effect.automaticMovementDisabled);
      if (!this.isAirUnit(unit) && this.board.centralHazard.phase === 'warning' && this.isOnCentralPassage(unit.x, unit.y)) {
        if (!unit.stunned) {
          unit.isVortexEvacuating = true;
          const hazard = this.board.centralHazard;
          const exits = [-1, 1]
            .map((side) => ({
              x: hazard.x + side * (hazard.lakeRadius + unit.collisionRadius + 8),
              y: hazard.y,
            }))
            .sort((a, b) => Math.abs(a.x - unit.x) - Math.abs(b.x - unit.x));
          const exitTarget = { ...exits[0], hp: 1, collisionRadius: 0, type: 'vortex-exit' };
          waypoints = this.moveAutomatically(unit, exitTarget, false, [], deadline, {
            goalRadius: 2,
            ignoreTargetEligibility: true,
            ignoreVisibleEnemies: true,
          });
        }
        unit.x = startX;
        unit.y = startY;
        unit.focus = startFocus;
        unit.facing = startFacing;
        unit.detonateOnArrival = startDetonateOnArrival;
        if (waypoints.length) {
          unit.waypoints = waypoints;
          return;
        }
        unit.isVortexEvacuating = false;
        unit.movementRemaining = startMovementRemaining;
        continue;
      }
      unit.isVortexEvacuating = false;
      let customMovement;
      const confusion = unit.effects.find((effect) => effect.type === 'confused');
      const fear = unit.effects.find((effect) => effect.type === 'fear');
      if (fear && !unit.charmed && !unit.stunned && !unit.rooted) {
        unit.focus = null;
        const origin = fear.fearOrigin || fear.sourceUnit || { x: unit.x - (unit.team === 0 ? 1 : -1), y: unit.y };
        let dx = unit.x - origin.x;
        let dy = unit.y - origin.y;
        const length = Math.hypot(dx, dy) || 1;
        const distance = Math.max(unit.movementRemaining, Number(fear.fleeDistance) || unit.sightRange);
        const fleeTarget = {
          x: Math.max(unit.collisionRadius, Math.min(this.board.width - unit.collisionRadius, unit.x + dx / length * distance)),
          y: Math.max(unit.collisionRadius, Math.min(this.board.height - unit.collisionRadius, unit.y + dy / length * distance)),
          hp: 1,
          collisionRadius: 0,
        };
        customMovement = {
          handled: true,
          waypoints: this.moveAutomatically(unit, fleeTarget, false, [], deadline, {
            goalRadius: 2,
            ignoreTargetEligibility: true,
            ignoreVisibleEnemies: true,
          }),
        };
      } else if (confusion && !unit.charmed) {
        confusion.confusionPhase = (confusion.confusionPhase || 0) + GAME_PARAMS.status.confusionPhaseStepRadians;
        const phase = confusion.confusionPhase;
        const denominator = 1 + Math.sin(phase) ** 2;
        const radius = unit.collisionRadius * GAME_PARAMS.status.confusionRadiusUnitMultiplier;
        const localX = radius * Math.cos(phase) / denominator;
        const localY = radius * Math.sin(phase) * Math.cos(phase) / denominator;
        const angle = confusion.confusionAngle || 0;
        unit.focus = null;
        customMovement = {
          handled: true,
          waypoints: unit.stunned || unit.rooted ? [] : [{
            x: confusion.confusionOrigin.x + localX * Math.cos(angle) - localY * Math.sin(angle),
            y: confusion.confusionOrigin.y + localX * Math.sin(angle) + localY * Math.cos(angle),
          }],
        };
      } else try {
        customMovement = unit.charmed ? null : this.applyHeroHook(unit, 'planTurnMovement', deadline);
      } catch (error) {
        this.recordMovementDiagnostic('movement-planning-exception', unit, { error: String(error?.stack || error) });
        console.error('Hero movement planning failed:', error);
        unit.x = startX;
        unit.y = startY;
        unit.movementRemaining = startMovementRemaining;
        unit.focus = startFocus;
        unit.facing = startFacing;
        unit.detonateOnArrival = startDetonateOnArrival;
        continue;
      }
      if (customMovement?.handled) {
        waypoints = customMovement.waypoints || [];
      } else if (automaticMovementDisabled) {
        unit.focus = null;
        waypoints = [];
      } else if (unit.charmed && unit.charmTarget?.hp > 0) {
        unit.focus = null;
        waypoints = this.moveAutomatically(unit, unit.charmTarget, false, this.targetsFor(unit), deadline, {
          goalRadius: unit.collisionRadius + unit.charmTarget.collisionRadius,
          ignoreTargetEligibility: true,
          ignoreVisibleEnemies: true,
        });
      } else if (!unit.stunned && unit.stats.targetPreference === 'allies') {
        const allies = this.targetsFor(unit);
        unit.validateFocus(allies);
        if (!unit.focus) unit.updateFocus(allies);
        if (!unit.focus) {
          const visibleAlly = unit.selectTarget(allies, { maxRange: unit.sightRange });
          if (visibleAlly) {
            waypoints = this.moveAutomatically(unit, visibleAlly, true, allies, deadline);
          } else {
            const enemyTurrets = this.board.turrets
              .filter((turret) => turret.team !== unit.team && turret.hp > 0)
              .sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b));
            const target = enemyTurrets[0] || this.board.towers
              .filter((tower) => tower.team !== unit.team && tower.hp > 0)
              .sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b))[0];
            waypoints = this.moveAutomatically(unit, target, false, allies, deadline);
          }
        }
      } else if (!unit.stunned) {
        const enemies = this.targetsFor(unit);
        unit.validateFocus(enemies);
        if (!unit.focus) {
          let visible = unit.selectTarget(enemies, { maxRange: unit.sightRange });
          if (!visible) {
            const enemyTurrets = this.board.turrets
              .filter((turret) => turret.team !== unit.team && turret.hp > 0)
              .sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b));
            const target = enemyTurrets[0] || this.board.towers.find(
              (tower) => tower.team !== unit.team && tower.hp > 0,
            );
            waypoints = waypoints.concat(this.moveAutomatically(unit, target, false, enemies, deadline));
            visible = unit.selectTarget(enemies, { maxRange: unit.sightRange });
          }
          const hasAttackTarget = Boolean(unit.selectTarget(enemies, { maxRange: unit.attackRange }));
          if (!unit.focus && visible && !hasAttackTarget)
            waypoints = waypoints.concat(this.moveAutomatically(unit, visible, true, enemies, deadline));
          unit.updateFocus(enemies);
        }
        if (unit.focus && (unit.attackDistanceTo(unit.focus) > unit.attackRangeAgainst(unit.focus) ||
            unit.shouldSeekPreferredAttackPosition(unit.focus)))
          waypoints = waypoints.concat(this.moveAutomatically(unit, unit.focus, true, enemies, deadline));
      }
      unit.x = startX;
      unit.y = startY;
      if (waypoints.length) {
        // Focus selected by path simulation is only real once the unit reaches
        // that point. Let frame movement reacquire it so AC gain can use the
        // voluntary budget actually spent before that moment.
        if (!startFocus && unit.focus) {
          if (unit.attackDistanceTo(unit.focus) <= unit.attackRangeAgainst(unit.focus))
            unit.turnACFocusSpendBefore = 0;
          unit.focus = null;
        }
        unit.waypoints = waypoints;
        unit.automaticMovement = {
          startingBudget: startMovementRemaining,
          plannedSpend: Math.max(0, startMovementRemaining - unit.movementRemaining),
          actualSpend: 0,
        };
        return;
      }
      const acquiredInRangeFocus = unit.focus && unit.focus.hp > 0 && unit.canTarget(unit.focus) &&
        unit.attackDistanceTo(unit.focus) <= unit.attackRangeAgainst(unit.focus)
        ? unit.focus
        : null;
      if (unit.focus && unit.attackDistanceTo(unit.focus) <= unit.attackRangeAgainst(unit.focus))
        clearMovementBlockStatus(unit);
      unit.automaticMovement = null;
      unit.movementRemaining = startMovementRemaining;
      unit.focus = automaticMovementDisabled ? null : acquiredInRangeFocus || startFocus;
      if (unit.focus && unit.turnACFocusSpendBefore === null) unit.turnACFocusSpendBefore = 0;
      unit.facing = startFacing;
      unit.detonateOnArrival = startDetonateOnArrival;
    }
    this.beginningMovementQueue = null;
    const onComplete = this.beginningMovementQueueComplete;
    this.beginningMovementQueueComplete = null;
    onComplete?.();
  }
};
