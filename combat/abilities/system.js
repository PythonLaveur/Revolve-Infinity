import { applyResistance, scaleDamage } from '../units/damage.js';
import { collisionRadiusOf, edgeDistanceBetween, edgeDistanceToPoint, isBuildingTarget } from '../units/stats.js';
import { movementTypeOf } from '../units/movement_mode.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';

const hasDirectAbilityDamage = (data) => Boolean(data.damage || data.damageFraction || data.targetMaxHpFraction || (data.scaling && data.damageType));

export function cast(game, card, caster, x, y, target = null) {

    if (game.phase !== 'battle') return false;
    if (game.winner !== null) return false;
    const player = game.activePlayer();
    const data = card?.kind === 'ability' && typeof card.abilityId === 'string'
      ? game.abilities?.[card.abilityId]
      : null;
    if (!data) {
      game.message = `Skill data unavailable: ${card?.abilityId || card?.name || 'unknown skill'}`;
      return false;
    }
    if (caster.burrowed) {
      game.message = 'Troop is underground';
      return false;
    }
    if (caster.isClone) {
      game.message = 'Clones cannot use abilities';
      return false;
    }
    if (caster.stunned || caster.effects.some((effect) => effect.type === 'fear')) {
      game.message = caster.effects.some((effect) => effect.type === 'fear') ? 'Troop is frightened' : 'Troop is stunned';
      return false;
    }
    if (caster.charmed || caster.effects.some((effect) =>
      effect.manualControlDisabled && effect.manualAbilitiesAllowed !== true)) {
      game.message = 'Troop is charmed and cannot use abilities';
      return false;
    }
    if (caster.effects.some((effect) => effect.type === 'silence')) {
      game.message = 'Troop is silenced and cannot use abilities';
      return false;
    }
    if (caster.team !== player.team) {
      game.message = 'Only your own troops can cast abilities';
      return false;
    }
    const temporaryTeamAction = card.allowAnyAlliedCaster && card.temporaryAction && card.ownerTeam === caster.team;
    if (data.troop !== caster.stats.id && !temporaryTeamAction) {
      game.message = `${caster.stats.name} can only cast its own abilities`;
      return false;
    }
    const heroValidation = game.applyHeroHook(caster, 'validateAbility', data, target, card, x, y);
    if (heroValidation?.valid === false) {
      game.message = heroValidation.message || `${card.name} cannot be used now`;
      return false;
    }
    const castCosts = game.applyHeroHook(caster, 'getCastCosts', data, target, card, x, y) || {};
    const apCost = castCosts.apCost ?? card.apCostOverride ?? card.apCost ?? data.apCost;
    const acCost = castCosts.acCost ?? data.acCost;
    const targeting = card.targetingOverride || data.targeting || (data.heal ? 'self' : 'area');
    if (targeting === 'unit') {
      const isSelf = target === caster && data.targetSelf;
      const isAlly = target?.team === caster.team && target !== caster;
      const isEnemy = target?.team !== caster.team;
      const isArenaStructure = [...game.board.turrets, ...game.board.towers].includes(target);
      const isNeutralDragon = target?.isNeutralDragonTarget && target.dragon === game.neutralDragon;
      const teamAllowed =
        data.targetTeam === 'ally'
          ? isAlly
          : data.targetTeam === 'enemy'
            ? isEnemy
            : isAlly || isEnemy || isSelf;
      const targetAllowed = game.board.troops.includes(target)
        ? !target.burrowed
        : (isArenaStructure || isNeutralDragon) && (hasDirectAbilityDamage(data) || data.targetArenaStructures) && data.targetTeam !== 'ally';
      const valid =
        target &&
        target.directTargetable !== false &&
        !target.isUntargetable &&
        targetAllowed &&
        target.hp > 0 &&
        teamAllowed &&
        edgeDistanceBetween(caster, target) <= (data.targetRange ?? Infinity);
      if (!valid) {
        game.message =
          data.targetTeam === 'ally'
            ? `Select a valid ally within ${data.targetRange} units before casting ${card.name}`
            : `Select a valid target before casting ${card.name}`;
        return false;
      }
    }
    let teleportDestination = null;
    let dashPath = null;
    if (data.teleportToTarget) {
      teleportDestination = game.teleportDestination(caster, target);
      if (!teleportDestination) {
        game.message = 'No free air space near that ally';
        return false;
      }
    }
    if (data.dashToTarget) {
      if (data.dashIgnoresTerrain) {
        // Terrain-ignoring dashes travel directly to the target. Their skill
        // range was already checked above; requiring a path or basic-attack
        // range here incorrectly rejects leaps over walls and structures.
        dashPath = [{ x: caster.x, y: caster.y }, { x: target.x, y: target.y }];
      } else {
        dashPath = game.findPath(caster, target);
        const destination = dashPath[dashPath.length - 1];
        if (
          !destination ||
          Math.max(0, Math.hypot(destination.x - target.x, destination.y - target.y) - caster.collisionRadius - collisionRadiusOf(target)) > caster.attackRange
        ) {
          game.message = 'No path into attack range';
          return false;
        }
      }
    }
    let summonPlacement = null;
    if (
      targeting === 'area' &&
      data.castRange &&
      edgeDistanceToPoint(caster, x, y) > data.castRange
    ) {
      game.message = `Choose an area within ${data.castRange} units`;
      return false;
    }
    if (targeting === 'area' && data.summonBuilding) {
      // Validate with the summoned building's real footprint. A generic
      // isBuilding placeholder can be much smaller than the actual summon.
      const placementStats = caster.stats.foundryBuildings?.[data.summonBuilding] || { isBuilding: true };
      const placementPlan = game.planDirectBuildingPlacement?.(caster.team, x, y, placementStats);
      summonPlacement = placementPlan
        ? (placementPlan.valid ? placementPlan.position : null)
        : game.findPlacementPosition(caster.team, x, y, placementStats);
      if (!summonPlacement || (data.castRange && edgeDistanceBetween(caster, summonPlacement) > data.castRange)) {
        game.message = placementPlan?.reason
          ? `Invalid building placement: ${placementPlan.reason}`
          : 'Invalid building placement: arena edge, obstacle, or enemy deployment zone';
        return false;
      }
      x = summonPlacement.x;
      y = summonPlacement.y;
    }
    if (targeting === 'direction' && Math.hypot(x - caster.x, y - caster.y) < 1) {
      game.message = 'Choose a direction before casting';
      return false;
    }
    const directionalTargets =
      targeting === 'direction' ? game.directionalAbilityTargets(data, caster, x, y) : null;
    if (player.ap < apCost) {
      game.message = 'Not enough AP';
      return false;
    }
    const acPayer = castCosts.acPayer || caster;
    if (acPayer.team !== caster.team || acPayer.hp <= 0 || acPayer.ac < acCost) {
      game.message = 'Not enough AC';
      return false;
    }
    player.ap -= apCost;
    game.spendAC(acPayer, acCost);
    if (caster.hp <= 0) {
      game.message = 'Troop was defeated by its bleed before casting';
      return false;
    }
    caster.combatActionSequence = (caster.combatActionSequence || 0) + 1;
    const actionData = { ...data, actionInstanceId: `${data.id}:${caster.combatActionSequence}` };
    const customCast = game.applyHeroHook(caster, 'castAbility', actionData, {
      x, y, target, card, actionId: actionData.actionInstanceId, teleportDestination, dashPath, summonPlacement,
    });
    if (customCast?.continueTargeting) {
      game.targetingContinuation = { caster, card, abilityId: data.id, previewData: customCast.previewData || null };
      game.message = customCast.message || 'Choose the next targeting point';
      return true;
    }
    if (game.targetingContinuation?.caster === caster && game.targetingContinuation.abilityId === data.id)
      game.targetingContinuation = null;
    if (customCast?.handled) {
      // Hero module handled this ability's unique targeting behavior.
    } else if (targeting === 'self') {
      game.applyAbilityToTarget(actionData, caster, caster);
    } else if (targeting === 'area' && data.delayedStrike) {
      game.board.strikes.push({
        abilityId: data.id,
        caster,
        team: caster.team,
        x,
        y,
        radius: data.radius * (caster.skillStatMultiplier?.('areaRadius') || 1),
        remainingTurns: data.delayTurns,
      });
    } else if (targeting === 'unit' && data.projectile) {
      game.board.projectiles.push({
        abilityId: data.id,
        caster,
        targetUnit: target,
        from: { x: caster.x, y: caster.y },
        speed: data.projectileSpeed || GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond,
        progress: 0,
      });
    } else if (targeting === 'unit') {
      if (data.selfDefenseArmor || data.selfDefenseMagicResist) {
        caster.addEffect({
          id: `${data.id}-self-defense`,
          type: 'defense',
          armor: data.selfDefenseArmor || 0,
          magicResist: data.selfDefenseMagicResist || 0,
          remainingTurns: data.duration,
        });
      }
      if (data.dashToTarget) {
        caster.focus = target;
        caster.waypoints = dashPath.slice(1);
        caster.dashingTo = caster.waypoints.length ? target : null;
        if (caster.waypoints.length) {
          const first = caster.waypoints[0];
          caster.facing = Math.atan2(first.y - caster.y, first.x - caster.x);
        }
      } else game.applyAbilityToTarget(actionData, caster, target, teleportDestination);
    } else if (targeting === 'area' && data.projectile) {
      game.board.projectiles.push({
        abilityId: data.id,
        caster,
        from: { x: caster.x, y: caster.y },
        targetPoint: { x, y },
        speed: data.projectileSpeed || GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond,
        progress: 0,
      });
    } else if (targeting === 'area' && data.createsZone) {
      const radius = data.radius * (caster.skillStatMultiplier?.('areaRadius') || 1);
      game.board.zones.push({
        abilityId: data.id,
        caster,
        team: caster.team,
        x,
        y,
        radius,
        remainingTurns: data.duration,
      });
    } else if (targeting === 'area') {
      game.applyAbilityArea(actionData, caster, x, y);
    } else if (targeting === 'direction') {
      game.applyDirectionalAbility(actionData, caster, directionalTargets, x, y);
    }
    if (!customCast?.keepCard) player.abilityHand.play(card);
    game.board.removeDefeated();
    game.resolveStructureOutcomes();
    game.addEvent(`${game.teamName(caster.team)} ${card.name} cast.`, caster.team);
    return true;
  
}

export function applyAbilityArea(game, data, caster, x, y) {

    const radius = (data.radius || 0) * (caster.skillStatMultiplier?.('areaRadius') || 1);

    if (
      data.damage ||
      data.damageFraction ||
      data.targetMaxHpFraction ||
      data.damagePerTurn ||
      data.damagePerTurnScaling ||
      data.scaling
    )
      game.showDamageArea({ x, y, radius, team: caster.team });
    const targets = game.board.troops.filter(
      (troop) =>
        !troop.burrowed &&
        !troop.isUntargetable &&
        troop.team !== caster.team &&
        Math.hypot(troop.x - x, troop.y - y) <= radius + collisionRadiusOf(troop),
    );
    // Delayed Skyfall Bomb remains troop-only until its turret interaction is designed.
    if (hasDirectAbilityDamage(data) && !data.delayedStrike) {
      targets.push(
        ...[...game.board.turrets, ...game.board.towers].filter(
          (structure) =>
            structure.hp > 0 &&
            structure.team !== caster.team &&
            Math.hypot(structure.x - x, structure.y - y) <= radius + collisionRadiusOf(structure),
        ),
      );
      const dragon = game.neutralDragonTargetFor(caster.team);
      if (dragon && Math.hypot(dragon.x - x, dragon.y - y) <= radius + collisionRadiusOf(dragon))
        targets.push(dragon);
    }
      const alsoHitsAir = targets.some((target) => movementTypeOf(target) === 'air');
    for (const target of targets) game.applyAbilityToTarget(data, caster, target, null, { alsoHitsAir });
  
}

export function applyAbilityToTarget(game, data, caster, target, teleportDestination = null, damageFlags = {}) {
    if (game.applyHeroHook(caster, 'activateAbility', data, target, teleportDestination)) return;
    const addEffect = (effect) => target.addEffect({
      ...effect,
      sourceUnit: caster,
      sourceActionId: data.actionInstanceId || data.id,
      sourceActionType: data.id,
    });
    if (data.domeHealth || data.domeHealthScaling) {
      caster.addEffect({
        id: `${data.id}-dome`,
        type: 'protective-dome',
        radius: data.domeRadius,
        remainingAmount: data.domeHealth || scaleDamage(caster.effectiveScalingStats, data.domeHealthScaling || {}),
        remainingTurns: data.duration,
      });
      return;
    }
    if (data.groupEffect) {
      const members = game.board.troops.filter(
        (troop) => troop.squadId === caster.squadId && troop.hp > 0,
      );
      for (const member of members) {
        member.addEffect({
          id: `${data.id}-${data.groupEffect}`,
          type: data.groupEffect,
          stunDuration: data.stunDuration,
          remainingTurns: data.duration,
          sourceUnit: caster,
          sourceActionId: data.actionInstanceId || data.id,
          sourceActionType: data.id,
        });
      }
      return;
    }
    if (data.teleportToTarget && teleportDestination) {
      const dx = teleportDestination.x - caster.x;
      const dy = teleportDestination.y - caster.y;
      if (Math.hypot(dx, dy) > 0) caster.facing = Math.atan2(dy, dx);
      caster.x = teleportDestination.x;
      caster.y = teleportDestination.y;
      caster.waypoints = [];
      caster.validateFocus(game.targetsFor(caster));
      for (const troop of [caster, target]) {
        const speedMultiplier =
          1 + (data.moveSpeedMultiplier - 1) * game.allyBonusMultiplier(troop);
        troop.addEffect({
          id: `${data.id}-move-speed`,
          type: 'move-speed',
          multiplier: speedMultiplier,
          remainingSeconds: data.durationSeconds,
        });
      }
    }
    const buffMultiplier = target.team === caster.team ? game.allyBonusMultiplier(target) : 1;
    const healing =
      ((data.heal || 0) + scaleDamage(caster.effectiveScalingStats, data.healScaling || {})) * buffMultiplier;
    if (healing > 0) game.applyHealing(target, healing, caster);
    if (data.acGenerationMultiplier) {
      const multiplier = 1 + (data.acGenerationMultiplier - 1) * buffMultiplier;
      addEffect({
        id: `${data.id}-ac-generation`,
        type: 'ac-generation',
        multiplier,
        remainingTurns: data.duration,
      });
    }
    if (data.rangeMultiplier) {
      const rangeEffect = addEffect({
        id: `${data.id}-range`,
        type: 'attack-range',
        multiplier: data.rangeMultiplier,
        remainingTurns: data.duration,
      });
      if (
        rangeEffect &&
        target.focus &&
        typeof target.attackDistanceTo === 'function' &&
        target.attackDistanceTo(target.focus) > target.attackRangeAgainst(target.focus)
      ) target.focus = null;
    }
    if (data.defenseArmor || data.defenseMagicResist) {
      addEffect({
        id: `${data.id}-defense`,
        type: 'defense',
        armor: (data.defenseArmor || 0) * buffMultiplier,
        magicResist: (data.defenseMagicResist || 0) * buffMultiplier,
        remainingTurns: data.duration,
      });
    }
    const shieldAmount =
      (data.shieldAmount || scaleDamage(caster.effectiveScalingStats, data.shieldScaling || {})) * buffMultiplier;
    if (shieldAmount > 0) {
      addEffect({
        id: `${data.id}-shield`,
        type: data.momentumShield ? 'momentum-shield' : 'shield',
        sourceUnit: data.momentumShield ? caster : null,
        remainingAmount: shieldAmount,
        remainingTurns: data.duration,
        momentumRadius: data.momentumRadius,
        momentumDamagePerUnit: data.momentumDamagePerUnit,
        momentumConversionRateBonus: data.momentumConversionRateBonus,
        maxSpeedBonus: data.maxMomentumSpeedBonus,
      });
    }
    if (data.damageTakenToShield) {
      addEffect({
        id: `${data.id}-damage-to-shield`,
        type: 'damage-to-shield',
        multiplier: data.damageTakenToShield * buffMultiplier,
        triggerRadius: data.shieldTriggerRadius,
        remainingTurns: data.duration,
      });
    }
    if (data.reflectMultiplier) {
      addEffect({
        id: `${data.id}-reflection`,
        type: 'damage-reflect',
        multiplier: data.reflectMultiplier * buffMultiplier,
        radius: data.reflectRadius,
        remainingTurns: data.duration,
      });
    }
    if (data.silence && target.stats) {
      addEffect({
        id: `${data.id}-silence`,
        type: 'silence',
        remainingTurns: data.duration,
      });
    }
    const knockbackForce = (data.knockbackForce || 0) + scaleDamage(caster.effectiveScalingStats, data.knockbackScaling || {});
    if (knockbackForce > 0 && target.stats && !target.isNeutralDragonTarget)
      game.knockbackTarget(caster, target, knockbackForce);
    if (data.damage || data.damageFraction || data.targetMaxHpFraction || data.scaling)
      return game.damageWithAbility(data, caster, target, damageFlags);
  
}

export function teleportDestination(game, caster, target) {

    const positions = [{ x: target.x, y: target.y }];
    for (const distance of [42, 56, 70]) {
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        positions.push({
          x: target.x + Math.cos(angle) * distance,
          y: target.y + Math.sin(angle) * distance,
        });
      }
    }
    return (
      positions.find(
        (position) =>
          position.x >= 0 &&
          position.x <= game.board.width &&
          position.y >= 0 &&
          position.y <= game.board.height &&
          !game.isBlockedByTroop(
            position.x,
            position.y,
            20,
            caster,
            movementTypeOf(caster),
          ),
      ) || null
    );
  
}

export function damageWithAbility(game, data, caster, target, damageFlags = {}) {

    const type = data.damageType || 'physical';
    const hpFractionDamage = Math.round(
      (target.maxHp || 0) * ((data.damageFraction || 0) + (data.targetMaxHpFraction || 0)),
    );
    const rawBase = Math.round(
      (data.damage || 0) + scaleDamage(caster.effectiveScalingStats, data.scaling || {}) + hpFractionDamage,
    );
    const raw = game.modifyPreMitigationDamage(target, rawBase, caster, { damageType: type, ...damageFlags });
    const resistance =
      type === 'magic'
        ? (target.magicResist ?? target.stats?.magicResist ?? 0)
        : (target.armor ?? target.stats?.armor ?? 0);
    const finiteStat = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
    const armorPen = type === 'physical'
      ? finiteStat(caster.flatArmorPen) + finiteStat(target.stats?.flatArmorPen ?? target.flatArmorPen) * (Number(data.flatArmorPenetrationFromTargetFraction) || 0)
      : finiteStat(caster.flatMagicPen);
    const percentPen = finiteStat(type === 'magic' ? caster.magicPenPercent : caster.armorPenPercent);
    const damageMultiplier = data.buildingDamageMultiplier !== undefined &&
      !target.isNeutralDragonTarget && isBuildingTarget(target)
      ? data.buildingDamageMultiplier
      : !target.stats || target.isArenaStructure
        ? (caster.stats.structureDamageMultiplier ?? 1) * (data.structureDamageMultiplier ?? 0.5)
        : 1;
    const mitigatedDamage =
      applyResistance(raw, resistance, type, armorPen, percentPen) * damageMultiplier;
    game.history.reduction(caster, target, raw - mitigatedDamage);
    const dealt = game.applyDamage(target, mitigatedDamage, caster, {
      ranged: ['area', 'direction', 'unit'].includes(data.targeting),
      damageType: type,
      actionId: data.actionInstanceId || data.id,
      sourceActionType: data.id,
      ...damageFlags,
      mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, resistance, type, armorPen, percentPen) / raw)) : 1,
    });
    game.applyHeroHook(caster, 'onAbilityHit', data, target, dealt);
    return dealt;
  
}

export function directionalAbilityTargets(game, data, caster, x, y) {

    let dx = x - caster.x;
    let dy = y - caster.y;
    const aimDistance = Math.hypot(dx, dy);
    const maxAimDistance = data.range + collisionRadiusOf(caster);
    if (data.range && aimDistance > maxAimDistance) {
      dx = (dx / aimDistance) * maxAimDistance;
      dy = (dy / aimDistance) * maxAimDistance;
    }
    const lengthSquared = dx * dx + dy * dy;
    const candidates =
      data.targetTeam === 'ally'
        ? game.board.troops
        : hasDirectAbilityDamage(data)
          ? [...game.board.troops, ...game.board.turrets, ...game.board.towers, ...(game.neutralDragonTargetFor(caster.team) ? [game.neutralDragonTargetFor(caster.team)] : [])]
          : game.board.troops;
    const hits = candidates
      .filter((target) => {
        if (target.hp <= 0 || target.burrowed || target.isUntargetable) return false;
        if (data.targetTeam === 'ally') return target.team === caster.team && target !== caster;
        if (data.targetTeam === 'enemy') return target.team !== caster.team;
        return target.team !== caster.team;
      })
      .map((target) => {
        const projection =
          ((target.x - caster.x) * dx + (target.y - caster.y) * dy) / lengthSquared;
        const nearestX = caster.x + projection * dx;
        const nearestY = caster.y + projection * dy;
        return {
          target,
          projection,
          distance: Math.hypot(target.x - nearestX, target.y - nearestY),
          radius: collisionRadiusOf(target),
        };
      })
      .filter((hit) => {
        if (data.arcAngle) {
          const targetDistance = Math.hypot(hit.target.x - caster.x, hit.target.y - caster.y);
          const centerAngle = Math.atan2(dy, dx);
          const targetAngle = Math.atan2(hit.target.y - caster.y, hit.target.x - caster.x);
          const difference = Math.atan2(
            Math.sin(targetAngle - centerAngle),
            Math.cos(targetAngle - centerAngle),
          );
          return (
            targetDistance <= data.range + collisionRadiusOf(caster) + hit.radius && Math.abs(difference) <= (data.arcAngle * Math.PI) / 360 + Math.asin(Math.min(1, hit.radius / Math.max(1, targetDistance)))
          );
        }
        const padding = hit.radius / Math.max(1, Math.sqrt(lengthSquared));
        return hit.projection >= -padding && hit.projection <= 1 + padding && hit.distance <= (data.lineWidth || 24) + hit.radius;
      })
      .sort((a, b) => a.projection - b.projection);
    const targets = data.hitMode === 'first' ? hits.slice(0, 1) : hits;
    return targets.map((hit) => hit.target);
  
}

export function applyDirectionalAbility(game, data, caster, targets, x, y) {

    if (!targets.length && !data.allowEmptyTarget) return;
    if (
      (data.damage || data.damageFraction || data.targetMaxHpFraction || data.scaling) &&
      data.arcAngle
    ) {
      game.showDamageArea({
        kind: 'arc',
        x: caster.x,
        y: caster.y,
        angle: Math.atan2(y - caster.y, x - caster.x),
        range: data.range,
        arcAngle: data.arcAngle,
        team: caster.team,
      });
    }
    const chain = targets.length ? [targets[0]] : [];
    while (chain.length && chain.length < (data.ricochetCount || 0) + 1) {
      const previous = chain[chain.length - 1];
      const next = game.targetsFor(caster)
        .filter(
          (enemy) =>
            !enemy.burrowed &&
            enemy.hp > 0 &&
            !chain.includes(enemy) &&
            edgeDistanceBetween(previous, enemy) <= data.ricochetRange,
        )
        .sort(
          (a, b) =>
            edgeDistanceBetween(previous, a) - edgeDistanceBetween(previous, b),
        )[0];
      if (!next) break;
      chain.push(next);
    }
    if (data.showRicochetPath) {
      const points = [{ x: caster.x, y: caster.y }, ...chain.map(({ x, y }) => ({ x, y }))];
      if (!chain.length) {
        let dx = x - caster.x;
        let dy = y - caster.y;
        const length = Math.hypot(dx, dy) || 1;
        const scale = Math.min(length, data.range + collisionRadiusOf(caster)) / length;
        points.push({ x: caster.x + dx * scale, y: caster.y + dy * scale });
      }
      game.board.areaEffects.push({
        kind: 'ricochet-path',
        points,
        team: caster.team,
        duration: 0.85,
        remainingSeconds: 0.85,
      });
    }
      const alsoHitsAir = targets.some((target) => movementTypeOf(target) === 'air');
    for (const target of chain) {
      const damage = game.applyAbilityToTarget(data, caster, target, null, { alsoHitsAir }) || 0;
      if (
        data.bleedFraction &&
        target.stats &&
        !game.board.turrets.includes(target) &&
        !game.board.towers.includes(target)
      ) {
        target.addEffect({
          id: `${data.id}-bleed-${caster.team}`,
          type: 'bleed',
          intensity: Math.max(1, Math.round(damage * data.bleedFraction)),
          remainingTurns: data.duration,
        });
      }
    }
  
}

export function knockbackTarget(game, caster, target, distance) {
    if (target?.isNeutralDragonTarget || target?.knockbackImmune || target?.effects?.some((effect) => effect.knockbackImmune)) return false;

    // Explicit knockback is a forced displacement: target force does not
    // resist it. Mass alone determines travel distance.
    distance /= Math.max(0.1, target.mass ?? target.stats?.mass ?? 1);

    const dx = target.x - caster.x;
    const dy = target.y - caster.y;
    const length = Math.hypot(dx, dy) || 1;
    const direction =
      length === 1 && dx === 0 && dy === 0
        ? { x: Math.cos(caster.facing), y: Math.sin(caster.facing) }
        : { x: dx / length, y: dy / length };
    const start = { x: target.x, y: target.y };
    let requested = { x: target.x + direction.x * distance, y: target.y + direction.y * distance };
    const constrained = game.applyHeroHook?.(target, 'constrainForcedDisplacement', start, requested, {
      kind: 'knockback', source: caster,
    });
    if (constrained?.handled && Number.isFinite(constrained.x) && Number.isFinite(constrained.y))
      requested = { x: constrained.x, y: constrained.y };
    const constrainedDx = requested.x - target.x;
    const constrainedDy = requested.y - target.y;
    distance = Math.hypot(constrainedDx, constrainedDy);
    if (distance <= 1) return false;
    direction.x = constrainedDx / distance;
    direction.y = constrainedDy / distance;
    let low = 0;
    let high = distance;
    let destination = { x: target.x, y: target.y };
    for (let i = 0; i < 14; i++) {
      const mid = (low + high) / 2;
      const candidate = {
        x: Math.max(0, Math.min(game.board.width, target.x + direction.x * mid)),
        y: Math.max(0, Math.min(game.board.height, target.y + direction.y * mid)),
      };
      if (game.canMoveSegment(target, candidate, target)) {
        low = mid;
        destination = candidate;
      } else high = mid;
    }
    if (low > 1) {
      target.waypoints = [];
      target.knockbackWaypoints = [destination];
      target.facing = Math.atan2(direction.y, direction.x);
    }
  
}
