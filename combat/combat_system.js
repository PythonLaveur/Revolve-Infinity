import { collisionRadiusOf, edgeDistanceBetween } from './units/stats.js';
import { applyResistance, scaleDamage } from './units/damage.js';
import { GAME_PARAMS } from '../stats/constants/index.js';
import { movementTypeOf } from './units/movement_mode.js';
import { isDestructibleObstacle } from './units/obstacle_rules.js';

const finiteStat = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

export const CombatSystem = (Base) => class CombatSystem extends Base {
  notifyBasicAttackDamagePrepared(attacker, target, raw, profile) {
    this.notifyHeroHooks('onBasicAttackDamagePrepared', attacker, target, raw, profile);
    const active = new Set(this.activeHeroes());
    const effectSources = new Set((attacker.effects || []).map((effect) => effect.sourceUnit).filter(Boolean));
    for (const source of effectSources)
      if (!active.has(source)) this.applyHeroHook(source, 'onBasicAttackDamagePrepared', attacker, target, raw, profile);
  }
  targetEffectPenetrationBonus(target, profile, attribute) {
    const config = profile?.targetEffectPenetration;
    if (!config || config.attribute !== attribute) return 0;
    const value = (target?.effects || []).filter((effect) => effect.type === config.effectType)
      .reduce((total, effect) => total + (config.useEffectAmount
        ? Math.floor(Math.max(0, Number(effect.amount) || 0))
        : Math.max(0, Number(effect.stacks) || 1)) * (Number(config.amountPerStack) || 0), 0);
    return Math.min(Number(config.maximum) || Infinity, value);
  }
  applyAerialMeleeHover(attacker, target, attackStyle = attacker?.stats?.attackStyle) {
    if (!target || attackStyle !== 'melee' ||
        !(attacker.stats.movementType === 'air' || attacker.airborne) ||
        movementTypeOf(target) !== 'ground') return false;
    return attacker.addEffect({
      id: 'aerial-melee-hoovering',
      type: 'hoovering',
      category: 'other',
      displayLabel: 'Hoovering',
      refreshOnly: true,
      remainingTurns: GAME_PARAMS.combat.aerialMeleeHooveringTurns,
      sourceUnit: attacker,
      sourceActionType: 'basic-attack',
    });
  }
  attack(troop, target = null, { automatic = false } = {}) {
    if (this.winner !== null || this.phase !== 'battle') return false;
    if (!troop.stats.basicAttack || troop.isDrone) return false;
    if (troop.stunned || troop.charmed || (!automatic && troop.effects.some((effect) => effect.manualControlDisabled)) || troop.burrowed || troop.effects.some((effect) => effect.type === 'disarm')) return false;
    if (target && isDestructibleObstacle(target)) troop.movementObstacleTargetId = target.id;
    const profile = troop.stats.basicAttack;
    const forcedDamageType = troop.effects.find((effect) => effect.type === 'basic-attack-damage-type')?.damageType;
    const attackDamageType = forcedDamageType || profile.damageType;
    const targetless = profile.targetGroup === 'none';
    const enemies = this.targetsFor(troop);
    if (target?.isNeutralDragonTarget && target.dragon === this.neutralDragon && !enemies.includes(target))
      enemies.push(target);
    if (target?.stats?.isNeutralMonster && !enemies.includes(target)) enemies.push(target);
    if (!targetless) troop.validateFocus(enemies);
    if (!targetless && !troop.focus && !target) troop.updateFocus(enemies);
    const resolvedTarget = targetless ? null : target || troop.focus;
    const attackStyle = targetless ? troop.stats.attackStyle : troop.attackStyleAgainst(resolvedTarget);
    const attackProfile = { ...profile, attackStyle };
    const allyHeal =
      troop.stats.targetPreference === 'allies' &&
      (troop.stats.basicAttack.healFlat || troop.stats.basicAttack.healScaling);
    if (!targetless && (
      !resolvedTarget ||
      (resolvedTarget.team === troop.team && !allyHeal) ||
      resolvedTarget.hp <= 0
    ))
      return false;
    if (!targetless && !troop.eligibleTargets(enemies).includes(resolvedTarget)) return false;
    if (!targetless && troop.attackDistanceTo(resolvedTarget) > troop.attackRangeAgainst(resolvedTarget)) return false;
    if (
      allyHeal &&
      !enemies.some((ally) => ally.hp < ally.maxHp && troop.distanceToEdge(ally) <= troop.attackRangeAgainst(ally))
    )
      return false;
    if (troop.ac < troop.stats.attackCost) return false;

    if (troop.energy < (profile.energyCost || 0)) return false;
    this.spendAC(troop, troop.stats.attackCost);
    if (troop.hp <= 0) return false;
    if (profile.energyCost) this.consumeEnergy(troop, profile.energyCost, 'basic-attack');
    if (profile.energyGain) this.gainEnergy(troop, profile.energyGain, 'basic-attack');
    const turnKey = `${this.turns.turnNumber}:${this.turns.currentTeam}`;
    if (troop.basicAttackAnimationTurnKey !== turnKey) {
      troop.basicAttackAnimationTurnKey = turnKey;
      troop.basicAttackAnimationCount = 0;
    }
    troop.currentBasicAttackAnimationDelaySeconds =
      troop.basicAttackAnimationCount * GAME_PARAMS.combat.repeatedBasicAttackAnimationSpacingSeconds;
    troop.basicAttackAnimationCount += 1;
    troop.combatActionSequence = (troop.combatActionSequence || 0) + 1;
    troop.currentCombatActionId = `basic-attack:${troop.combatActionSequence}`;
    const overriddenAttack = this.applyHeroHook(troop, 'beforeBasicAttack', resolvedTarget, profile);
    if (overriddenAttack?.handled) {
      if (overriddenAttack.result !== false) this.applyAerialMeleeHover(troop, resolvedTarget, attackStyle);
      troop.currentBasicAttackAnimationDelaySeconds = 0;
      this.board.removeDefeated();
      return overriddenAttack.result;
    }
    if (targetless) {
      this.applyHeroHook(troop, 'onBasicAttack', null, 0, profile, []);
      troop.currentBasicAttackAnimationDelaySeconds = 0;
      this.board.removeDefeated();
      return 0;
    }
    const attackAnimation = this.startBasicAttackAnimation(troop, resolvedTarget, { ...attackProfile, damageType: attackDamageType }, allyHeal);
    troop.currentBasicAttackAnimationDelaySeconds = 0;
    if (allyHeal) {
      return this.applyHeroHook(troop, 'healAllies', resolvedTarget, enemies, profile);
    }
    this.applyAerialMeleeHover(troop, resolvedTarget, attackStyle);
    const targetHpBonus = resolvedTarget.stats
      ? Math.round((resolvedTarget.maxHp || 0) * (profile.targetMaxHpFraction || 0))
      : 0;
    const effective = troop.effectiveAttributes;
    const critChance = Math.max(0, Math.min(100, effective.criticalChance || 0));
    const isCritical = profile.canCrit !== false && Math.random() * 100 < critChance;
    // criticalDamage is a bonus in percentage points over the base 150% hit.
    const criticalMultiplier = isCritical
      ? (150 + (effective.criticalDamage || 0)) / 100
      : 1;
    const basicAttackMultiplier = troop.skillStatMultiplier?.('basicAttackDamage') || 1;
    const raw = finiteStat(
      (scaleDamage(troop.effectiveScalingStats, profile.scaling) + targetHpBonus) *
        basicAttackMultiplier * (profile.damageMultiplier || 1) * criticalMultiplier,
    );
    const calculateDamage = (victim) => {
      const preMitigationRaw = this.modifyPreMitigationDamage(victim, raw, troop, {
        damageType: attackDamageType,
        damageOverTime: false,
        sourceActionType: 'basic-attack',
      });
      if (attackDamageType === 'true') return Math.round(preMitigationRaw);
      if (attackDamageType === 'mixed') {
        return Math.round(
          applyResistance(preMitigationRaw / 2, victim.armor ?? victim.stats?.armor ?? 0, 'physical', troop.flatArmorPen, troop.armorPenPercent) +
          applyResistance(preMitigationRaw / 2, victim.magicResist ?? victim.stats?.magicResist ?? 0, 'magic', troop.flatMagicPen, troop.magicPenPercent),
        );
      }
      const resistance = finiteStat(attackDamageType === 'magic'
        ? victim.magicResist ?? victim.stats?.magicResist
        : victim.armor ?? victim.stats?.armor);
      const targetFlatPenetration = finiteStat(attackDamageType === 'physical'
        ? victim.flatArmorPen ?? victim.stats?.flatArmorPen
        : victim.flatMagicPen ?? victim.stats?.flatMagicPen);
      const targetPenetrationFraction = attackDamageType === 'physical'
        ? Number(profile.flatArmorPenetrationFromTargetFraction) || 0
        : 0;
      const flatPen = finiteStat(attackDamageType === 'physical' ? troop.flatArmorPen : troop.flatMagicPen) +
        targetFlatPenetration * targetPenetrationFraction;
      const percentPen = finiteStat(attackDamageType === 'magic' ? troop.magicPenPercent : troop.armorPenPercent) +
        (attackDamageType === 'physical' ? this.targetEffectPenetrationBonus(victim, profile, 'armorPenPercent') : 0);
      return Math.round(applyResistance(preMitigationRaw, resistance, attackDamageType, flatPen, percentPen));
    };
    const damageMultiplier = !resolvedTarget.stats || resolvedTarget.isArenaStructure
      ? (troop.stats.structureDamageMultiplier ?? 1)
      : 1;
    const damage = Math.round(calculateDamage(resolvedTarget) * damageMultiplier);
    if (attackStyle === 'ranged') {
      const attackGroup = {
        pendingCount: 0,
        attacker: troop,
        primaryTarget: resolvedTarget,
        profile: { ...attackProfile },
        totalDamage: 0,
        hitTargets: [],
      };
      this.queueBasicAttackProjectile(troop, resolvedTarget, attackProfile, {
        attackGroup,
        animation: attackAnimation,
        raw,
        damageType: attackDamageType,
        critical: isCritical,
        criticalMultiplier,
        actionId: troop.currentCombatActionId,
        armorPenetration: troop.flatArmorPen +
          finiteStat(resolvedTarget.flatArmorPen ?? resolvedTarget.stats?.flatArmorPen) * (Number(profile.flatArmorPenetrationFromTargetFraction) || 0),
        magicPenetration: troop.flatMagicPen,
        armorPenPercent: troop.armorPenPercent,
        magicPenPercent: troop.magicPenPercent,
        splashRadius: (troop.stats.basicAttack.aoeRadius || 0) * (troop.skillStatMultiplier?.('basicAttackRadius') || 1),
      });
      troop.focus = resolvedTarget;
      return damage;
    }
    this.history.reduction(troop, resolvedTarget, raw * damageMultiplier - damage);
    const splashRadius = (troop.stats.basicAttack.aoeRadius || 0) * (troop.skillStatMultiplier?.('basicAttackRadius') || 1);
    const splashCenter = profile.aoeCenter === 'attacker' ? troop : resolvedTarget;
    const hitsAir = splashRadius > 0 && this.board.troops.some((unit) =>
      unit.team !== troop.team && unit.hp > 0 && movementTypeOf(unit) === 'air' &&
      Math.hypot(unit.x - splashCenter.x, unit.y - splashCenter.y) <= splashRadius + unit.collisionRadius,
    );
    this.notifyBasicAttackDamagePrepared(troop, resolvedTarget, raw, attackProfile);
    const totalDamage = this.applyDamage(resolvedTarget, damage, troop, {
      ranged: attackStyle === 'ranged',
      damageType: attackDamageType,
      actionId: troop.currentCombatActionId,
      sourceActionType: 'basic-attack',
      critical: isCritical,
      criticalMultiplier,
      alsoHitsAir: hitsAir,
      mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, calculateDamage(resolvedTarget) / raw)) : 1,
    });
    const jungleSlow = troop.effects.find((effect) => effect.type === 'jungle-basic-slow');
    if (totalDamage > 0 && jungleSlow && resolvedTarget.addEffect)
      resolvedTarget.addEffect({
        id: `monument-killer-slow-${troop.id}`,
        type: 'move-speed',
        multiplier: 1 - jungleSlow.amount,
        remainingTurns: 2,
        isNegative: true,
        displayLabel: 'Slowed by a jungle hunter',
      });
    const hitTargets = [resolvedTarget];
    if (splashRadius > 0) {
      this.showDamageArea({
        x: splashCenter.x,
        y: splashCenter.y,
        radius: splashRadius,
        team: troop.team,
        visualKey: troop.stats.basicAttack.areaVisualKey,
      });
      const splashTargets = [...enemies];
      for (const obstacle of this.board.troops) {
        if (obstacle.areaDamageable && obstacle.team !== troop.team && !splashTargets.includes(obstacle))
          splashTargets.push(obstacle);
      }
      const neutralTarget = this.neutralDragonTargetFor(troop.team);
      if (neutralTarget && !splashTargets.includes(neutralTarget)) splashTargets.push(neutralTarget);
      for (const splashTarget of splashTargets) {
        if (
          splashTarget === resolvedTarget ||
          (!splashTarget.stats && !splashTarget.isArenaStructure) ||
          splashTarget.hp <= 0 ||
          !troop.canTarget(splashTarget, { allowAreaOnlyTarget: true }) ||
          Math.hypot(splashTarget.x - splashCenter.x, splashTarget.y - splashCenter.y) >
            splashRadius + collisionRadiusOf(splashTarget)
        )
          continue;
        const splashDamage = Math.round(calculateDamage(splashTarget) * (
          !splashTarget.stats || splashTarget.isArenaStructure ? (troop.stats.structureDamageMultiplier ?? 1) : 1
        ));
        this.notifyBasicAttackDamagePrepared(troop, splashTarget, raw, attackProfile);
        this.history.reduction(troop, splashTarget, raw - splashDamage);
        hitTargets.push(splashTarget);
        this.applyDamage(splashTarget, splashDamage, troop, {
          ranged: attackStyle === 'ranged',
          damageType: profile.damageType,
          actionId: troop.currentCombatActionId,
          sourceActionType: 'basic-attack',
          critical: isCritical,
          criticalMultiplier,
          alsoHitsAir: hitsAir,
          mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, calculateDamage(splashTarget) / raw)) : 1,
        });
      }
    }
    this.applyHeroHook(troop, 'onBasicAttack', resolvedTarget, totalDamage, attackProfile, hitTargets);
    this.notifyHeroHooks('onBasicAttackHit', troop, resolvedTarget, totalDamage, attackProfile, hitTargets, raw);
    troop.focus = resolvedTarget;
    this.board.removeDefeated();
    this.resolveStructureOutcomes();
    for (const player of this.players) {
      player.units = player.units.filter((u) => u.hp > 0);
    }
    return totalDamage;
  }
  queueBasicAttackProjectile(attacker, target, profile, options = {}) {
    if (!attacker || !target || !profile) return 0;
    const effective = attacker.effectiveAttributes;
    const criticalChance = Math.max(0, Math.min(100, effective.criticalChance || 0));
    const critical = options.critical ?? (profile.canCrit !== false && Math.random() * 100 < criticalChance);
    const criticalMultiplier = options.criticalMultiplier ?? (critical ? (150 + (effective.criticalDamage || 0)) / 100 : 1);
    const targetHpBonus = target.stats ? Math.round((target.maxHp || 0) * (profile.targetMaxHpFraction || 0)) : 0;
    const raw = options.raw ?? (scaleDamage(attacker.effectiveScalingStats, profile.scaling || {}) + targetHpBonus) *
      (attacker.skillStatMultiplier?.('basicAttackDamage') || 1) * (profile.damageMultiplier || 1) * criticalMultiplier;
    const group = options.attackGroup || {
      pendingCount: 0,
      attacker,
      primaryTarget: target,
      profile: { ...profile },
      totalDamage: 0,
      hitTargets: [],
    };
    group.pendingCount += 1;
    group.primaryTarget ||= target;
    const animation = options.animation || this.startBasicAttackAnimation(attacker, target, profile, false);
    animation.basicAttackResolution = {
      attacker,
      target,
      profile: { ...profile },
      raw,
      damageType: options.damageType || profile.damageType || 'physical',
      critical,
      criticalMultiplier,
      armorPenetration: options.armorPenetration ?? attacker.flatArmorPen,
      magicPenetration: options.magicPenetration ?? attacker.flatMagicPen,
      armorPenPercent: options.armorPenPercent ?? attacker.armorPenPercent,
      magicPenPercent: options.magicPenPercent ?? attacker.magicPenPercent,
      splashRadius: options.splashRadius ?? ((attacker.stats.basicAttack?.aoeRadius || 0) * (attacker.skillStatMultiplier?.('basicAttackRadius') || 1)),
      actionId: options.actionId || attacker.currentCombatActionId,
      attackGroup: group,
      metadata: options.metadata || null,
      from: animation.from ? { ...animation.from } : { x: attacker.x, y: attacker.y },
      maxRange: attacker.attackRangeAgainst(target) + collisionRadiusOf(attacker) + collisionRadiusOf(target),
    };
    const resistance = (options.damageType || profile.damageType) === 'magic'
      ? target.magicResist ?? target.stats?.magicResist ?? 0
      : target.armor ?? target.stats?.armor ?? 0;
    const type = options.damageType || profile.damageType || 'physical';
    const flatPen = type === 'physical' ? (options.armorPenetration ?? attacker.flatArmorPen) : (options.magicPenetration ?? attacker.flatMagicPen);
    const percentPen = type === 'magic' ? (options.magicPenPercent ?? attacker.magicPenPercent) : (options.armorPenPercent ?? attacker.armorPenPercent);
    const predictedRaw = type === 'true'
      ? raw
      : type === 'mixed'
      ? applyResistance(raw / 2, target.armor ?? target.stats?.armor ?? 0, 'physical', options.armorPenetration ?? attacker.flatArmorPen, options.armorPenPercent ?? attacker.armorPenPercent) +
        applyResistance(raw / 2, target.magicResist ?? target.stats?.magicResist ?? 0, 'magic', options.magicPenetration ?? attacker.flatMagicPen, options.magicPenPercent ?? attacker.magicPenPercent)
      : applyResistance(raw, resistance, type, flatPen, percentPen);
    const structureMultiplier = !target.stats || target.isArenaStructure ? (attacker.stats.structureDamageMultiplier ?? 1) : 1;
    return Math.round(predictedRaw * structureMultiplier);
  }
  resolveBasicAttackProjectile(animation) {
    const resolution = animation?.basicAttackResolution;
    if (!resolution) return;
    const { attacker, target, profile, raw, damageType, attackGroup } = resolution;
    const calculateDamage = (victim) => {
      const preMitigationRaw = this.modifyPreMitigationDamage(victim, raw, attacker, {
        damageType,
        damageOverTime: false,
        sourceActionType: 'basic-attack',
      });
      if (damageType === 'true') return Math.round(preMitigationRaw);
      if (damageType === 'mixed')
        return Math.round(
          applyResistance(preMitigationRaw / 2, victim.armor ?? victim.stats?.armor ?? 0, 'physical', resolution.armorPenetration, resolution.armorPenPercent) +
          applyResistance(preMitigationRaw / 2, victim.magicResist ?? victim.stats?.magicResist ?? 0, 'magic', resolution.magicPenetration, resolution.magicPenPercent),
        );
      const resistance = damageType === 'magic'
        ? victim.magicResist ?? victim.stats?.magicResist ?? 0
        : victim.armor ?? victim.stats?.armor ?? 0;
      const flatPen = damageType === 'physical' ? resolution.armorPenetration : resolution.magicPenetration;
      const percentPen = (damageType === 'magic' ? resolution.magicPenPercent : resolution.armorPenPercent) +
        (damageType === 'physical' ? this.targetEffectPenetrationBonus(victim, profile, 'armorPenPercent') : 0);
      return Math.round(applyResistance(preMitigationRaw, resistance, damageType, flatPen, percentPen));
    };
    const structureMultiplier = (victim) => !victim.stats || victim.isArenaStructure
      ? (attacker.stats.structureDamageMultiplier ?? 1)
      : 1;
    const center = profile.aoeCenter === 'attacker' ? attacker : target;
    const splashRadius = resolution.splashRadius;
    const candidates = splashRadius > 0 ? this.targetsFor(attacker) : [];
    if (splashRadius > 0) {
      for (const obstacle of this.board.troops)
        if (obstacle.areaDamageable && obstacle.team !== attacker.team && !candidates.includes(obstacle)) candidates.push(obstacle);
    }
    const neutralTarget = splashRadius > 0 ? this.neutralDragonTargetFor(attacker.team) : null;
    if (neutralTarget && !candidates.includes(neutralTarget)) candidates.push(neutralTarget);
    const splashTargets = candidates.filter((victim) =>
      victim !== target && victim.hp > 0 && !victim.burrowed && !victim.isUntargetable && attacker.canTarget(victim, { allowAreaOnlyTarget: true }) &&
      Math.hypot(victim.x - center.x, victim.y - center.y) <= splashRadius + collisionRadiusOf(victim),
    );
    const primaryInSplash = splashRadius > 0 && target.hp > 0 &&
      Math.hypot(target.x - center.x, target.y - center.y) <= splashRadius + collisionRadiusOf(target);
    const hitsAir = primaryInSplash && movementTypeOf(target) === 'air' ||
      splashRadius > 0 && splashTargets.some((victim) => movementTypeOf(victim) === 'air');
    if (splashRadius > 0)
      this.showDamageArea({ x: center.x, y: center.y, radius: splashRadius, team: attacker.team, visualKey: attacker.stats.basicAttack.areaVisualKey });
    const hitTargets = [];
    const applyProjectileHit = (victim) => {
      const resisted = calculateDamage(victim);
      const damage = Math.round(resisted * structureMultiplier(victim));
      this.history.reduction(attacker, victim, raw * structureMultiplier(victim) - damage);
      this.notifyBasicAttackDamagePrepared(attacker, victim, raw, profile);
      const dealt = this.applyDamage(victim, damage, attacker, {
        ranged: true,
        damageType,
        actionId: resolution.actionId,
        sourceActionType: 'basic-attack',
        critical: resolution.critical,
        criticalMultiplier: resolution.criticalMultiplier,
        alsoHitsAir: hitsAir,
        mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, resisted / raw)) : 1,
      });
      hitTargets.push(victim);
      this.applyHeroHook(attacker, 'onBasicAttackProjectileHit', victim, dealt, profile, resolution);
      this.notifyHeroHooks('onBasicAttackProjectileHitGlobal', attacker, victim, dealt, profile, resolution);
      this.notifyHeroHooks('onBasicAttackHit', attacker, victim, dealt, profile, [victim], raw);
      return dealt;
    };
    let primaryDamage = 0;
    if (target.hp > 0 && !target.burrowed && !target.isUntargetable) primaryDamage = applyProjectileHit(target);
    if (splashRadius > 0) {
      for (const victim of splashTargets) applyProjectileHit(victim);
    }
    const jungleSlow = attacker.effects.find((effect) => effect.type === 'jungle-basic-slow');
    if (primaryDamage > 0 && jungleSlow && target.hp > 0 && target.addEffect)
      target.addEffect({
        id: `monument-killer-slow-${attacker.id}`,
        type: 'move-speed',
        multiplier: 1 - jungleSlow.amount,
        remainingTurns: 2,
        isNegative: true,
        displayLabel: 'Slowed by a jungle hunter',
      });
    attackGroup.totalDamage += hitTargets.reduce((total, victim) => total + (victim === target ? primaryDamage : 0), 0);
    attackGroup.hitTargets.push(...hitTargets.filter((victim) => !attackGroup.hitTargets.includes(victim)));
    attackGroup.pendingCount -= 1;
    if (attackGroup.pendingCount <= 0) {
      if (attackGroup.hitTargets.length)
        this.applyHeroHook(attacker, 'onBasicAttack', attackGroup.primaryTarget, attackGroup.totalDamage, attackGroup.profile, attackGroup.hitTargets);
      this.board.removeDefeated();
      this.resolveStructureOutcomes();
      for (const player of this.players) player.units = player.units.filter((unit) => unit.hp > 0);
    }
  }
  startBasicAttackAnimation(attacker, target, profile, healing = false) {
    const ranged = (profile.attackStyle || attacker.stats.attackStyle) === 'ranged';
    const distance = edgeDistanceBetween(attacker, target);
    attacker.facing = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    const weaponVisual = attacker.stats.weaponVisuals?.[attacker.weaponSprite || attacker.stats.weaponSprite];
    const styles = ['swing', 'punch', 'hook', 'shove', 'stab'];
    const style = ranged ? null : profile.animation || weaponVisual?.animationStyle || styles[this.meleeAttackAnimationIndex++ % styles.length];
    const animation = {
      kind: ranged ? 'projectile' : 'melee',
      style,
      attacker,
      target,
      from: { x: attacker.x, y: attacker.y },
      damageType: healing ? 'heal' : profile.damageType,
      elapsed: 0,
      duration: ranged
        ? distance / (profile.projectileSpeed || GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond)
        : (profile.animationDuration || weaponVisual?.animationDurationSeconds || 0.42),
      facingAngle: attacker.facing,
      impactPoint: { x: target.x, y: target.y },
      animationIntensity: profile.animationIntensity ?? 1,
      impactTargetRadiusFraction: profile.impactTargetRadiusFraction ?? weaponVisual?.impactTargetRadiusFraction ?? 0.5,
      spinRevolutions: profile.spinRevolutions || 0,
      projectileColor: profile.projectileColor || null,
      projectileHandSide: profile.projectileHandSide || null,
      projectileHandOffset: profile.projectileHandOffset || 0,
      projectileArcOffset: profile.projectileArcOffset || 0,
      projectileSpriteKey: profile.projectileSpriteKey || null,
      projectileVisualWidth: profile.projectileVisualWidth || 0,
      projectileVisualHeight: profile.projectileVisualHeight || 0,
      projectileVerticalArc: profile.projectileVerticalArc || 0,
      delaySeconds: (attacker.currentBasicAttackAnimationDelaySeconds || 0) + (profile.animationDelaySeconds || 0),
    };
    this.board.attackAnimations.push(animation);
    return animation;
  }
  spendAC(troop, amount) {
    if (amount <= 0 || troop?.charmed) return;
    troop.ac -= amount;
    for (const effect of [...troop.effects].filter((active) => active.type === 'bleed')) {
      this.applyDamage(troop, effect.intensity);
      if (troop.hp <= 0) break;
    }
  }
};
