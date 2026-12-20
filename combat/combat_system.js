import { collisionRadiusOf, edgeDistanceBetween } from './units/stats.js';
import { applyResistance, scaleDamage } from './units/damage.js';
import { aggroAdjustedDistance } from './units/troop.js';

export const CombatSystem = (Base) => class CombatSystem extends Base {
  turretAttackRange(turret) {
    return turret.effects
      .filter((effect) => effect.type === 'attack-range')
      .reduce((range, effect) => range * effect.multiplier, turret.range);
  }
  turretAttackTarget(turret) {
    const range = this.turretAttackRange(turret);
    const canTarget = (target) => this.board.troops.includes(target) &&
      target.team !== turret.team && !target.stats?.isNeutralMonster && target.hp > 0 &&
      !target.burrowed && !target.isUntargetable && !this.isOnBridge(target.x, target.y) &&
      edgeDistanceBetween(turret, target) <= range;
    if (turret.focus && !canTarget(turret.focus)) turret.focus = null;
    if (!turret.focus) {
      turret.focus = this.board.troops
        .filter(canTarget)
        .sort((a, b) => aggroAdjustedDistance(turret, a) - aggroAdjustedDistance(turret, b))[0] || null;
    }
    return turret.focus;
  }
  attackTurret(turret, target) {
    const disabled = turret.stunned || turret.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type));
    if (!target || turret.hp <= 0 || disabled || turret.ac < turret.attackCost) return false;
    this.spendAC(turret, turret.attackCost);
    if (turret.hp <= 0) return false;
    this.board.projectiles.push({
      from: { x: turret.x, y: turret.y },
      to: target,
      source: turret,
      damage: turret.damage,
      damageType: 'mixed',
      team: turret.team,
      progress: 0,
    });
    return true;
  }
  prepareArenaStructuresForTurn(team) {
    for (const structure of [...this.board.turrets, ...this.board.towers]) {
      if (structure.team !== team || structure.hp <= 0) continue;
      const target = this.turretAttackTarget(structure);
      structure.stunned = structure.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup'].includes(effect.type));
      if (structure.stunned) {
        structure.ac = structure.initialAC;
      } else if (target) {
        structure.ac = Math.round((structure.acPerTurn ?? 15) * structure.acGenerationMultiplier) +
          Math.min(structure.ac, structure.attackCost);
      } else {
        structure.ac = structure.initialAC;
      }
    }
  }
  finishArenaStructuresTurn(team) {
    for (const structure of [...this.board.turrets, ...this.board.towers]) {
      if (structure.team !== team || structure.hp <= 0) continue;
      if (this.turretAttackTarget(structure)) structure.ac = Math.min(structure.ac, structure.attackCost);
      else structure.ac = structure.initialAC;
    }
  }
  attack(troop, target = null) {
    if (this.winner !== null || this.phase !== 'battle') return false;
    if ((troop.stats.isBuilding && !troop.stats.isNeutralMonster) || troop.isDrone) return false;
    if (troop.stunned || troop.burrowed) return false;
    const enemies = this.targetsFor(troop);
    if (target?.isNeutralDragonTarget && target.dragon === this.neutralDragon && !enemies.includes(target))
      enemies.push(target);
    if (target?.stats?.isNeutralMonster && !enemies.includes(target)) enemies.push(target);
    troop.validateFocus(enemies);
    if (!troop.focus && !target) troop.updateFocus(enemies);
    const resolvedTarget = target || troop.focus;
    const allyHeal =
      troop.stats.targetPreference === 'allies' &&
      (troop.stats.basicAttack.healFlat || troop.stats.basicAttack.healScaling);
    if (
      !resolvedTarget ||
      (resolvedTarget.team === troop.team && !allyHeal) ||
      resolvedTarget.hp <= 0
    )
      return false;
    if (!troop.eligibleTargets(enemies).includes(resolvedTarget)) return false;
    if (troop.attackDistanceTo(resolvedTarget) > troop.attackRange) return false;
    if (
      allyHeal &&
      !enemies.some((ally) => ally.hp < ally.maxHp && troop.distanceToEdge(ally) <= troop.attackRange)
    )
      return false;
    if (troop.ac < troop.stats.attackCost) return false;

    const profile = troop.stats.basicAttack;
    this.spendAC(troop, troop.stats.attackCost);
    if (troop.hp <= 0) return false;
    troop.combatActionSequence = (troop.combatActionSequence || 0) + 1;
    troop.currentCombatActionId = `basic-attack:${troop.combatActionSequence}`;
    const overriddenAttack = this.applyHeroHook(troop, 'beforeBasicAttack', resolvedTarget, profile);
    if (overriddenAttack?.handled) {
      this.board.removeDefeated();
      return overriddenAttack.result;
    }
    this.startBasicAttackAnimation(troop, resolvedTarget, profile, allyHeal);
    if (allyHeal) {
      return this.applyHeroHook(troop, 'healAllies', resolvedTarget, enemies, profile);
    }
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
    const raw = (scaleDamage(troop.effectiveScalingStats, profile.scaling) + targetHpBonus) * criticalMultiplier;
    const resistance = resolvedTarget.stats
      ? profile.damageType === 'magic'
        ? resolvedTarget.magicResist
        : resolvedTarget.armor
      : profile.damageType === 'magic'
        ? resolvedTarget.magicResist || 0
        : resolvedTarget.armor || 0;
    const damageMultiplier = !resolvedTarget.stats
      ? (troop.stats.structureDamageMultiplier ?? 1)
      : 1;
    const armorPen = profile.damageType === 'physical' ? troop.flatArmorPen : troop.flatMagicPen;
    const percentPen =
      profile.damageType === 'magic' ? troop.magicPenPercent : troop.armorPenPercent;
    const damage = Math.round(
      applyResistance(raw, resistance, profile.damageType, armorPen, percentPen) * damageMultiplier,
    );
    this.history.reduction(troop, resolvedTarget, raw * damageMultiplier - damage);
    const splashRadius = troop.stats.basicAttack.aoeRadius || 0;
    const splashCenter = profile.aoeCenter === 'attacker' ? troop : resolvedTarget;
    const hitsAir = splashRadius > 0 && this.board.troops.some((unit) =>
      unit.team !== troop.team && unit.hp > 0 && unit.stats?.movementType === 'air' &&
      Math.hypot(unit.x - splashCenter.x, unit.y - splashCenter.y) <= splashRadius + unit.collisionRadius,
    );
    const totalDamage = this.applyDamage(resolvedTarget, damage, troop, {
      ranged: troop.stats.attackStyle === 'ranged',
      damageType: profile.damageType,
      actionId: troop.currentCombatActionId,
      sourceActionType: 'basic-attack',
      critical: isCritical,
      criticalMultiplier,
      alsoHitsAir: hitsAir,
      mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, resistance, profile.damageType, armorPen, percentPen) / raw)) : 1,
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
      });
      const splashTargets = [...enemies];
      const neutralTarget = this.neutralDragonTargetFor(troop.team);
      if (neutralTarget && !splashTargets.includes(neutralTarget)) splashTargets.push(neutralTarget);
      for (const splashTarget of splashTargets) {
        if (
          splashTarget === resolvedTarget ||
          (!splashTarget.stats && !splashTarget.isArenaStructure) ||
          splashTarget.hp <= 0 ||
          !troop.canTarget(splashTarget) ||
          Math.hypot(splashTarget.x - splashCenter.x, splashTarget.y - splashCenter.y) >
            splashRadius + collisionRadiusOf(splashTarget)
        )
          continue;
        const splashResistance =
          profile.damageType === 'magic' ? splashTarget.magicResist : splashTarget.armor;
        const splashDamage = Math.round(
          applyResistance(
            raw,
            splashResistance,
            profile.damageType,
            profile.damageType === 'physical' ? troop.flatArmorPen : troop.flatMagicPen,
            profile.damageType === 'magic' ? troop.magicPenPercent : troop.armorPenPercent,
          ) * (splashTarget.stats ? 1 : (troop.stats.structureDamageMultiplier ?? 1)),
        );
        this.history.reduction(troop, splashTarget, raw - splashDamage);
        hitTargets.push(splashTarget);
        this.applyDamage(splashTarget, splashDamage, troop, {
          ranged: troop.stats.attackStyle === 'ranged',
          damageType: profile.damageType,
          actionId: troop.currentCombatActionId,
          sourceActionType: 'basic-attack',
          critical: isCritical,
          criticalMultiplier,
          alsoHitsAir: hitsAir,
          mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, splashResistance, profile.damageType, profile.damageType === 'physical' ? troop.flatArmorPen : troop.flatMagicPen, profile.damageType === 'magic' ? troop.magicPenPercent : troop.armorPenPercent) / raw)) : 1,
        });
      }
    }
    this.applyHeroHook(troop, 'onBasicAttack', resolvedTarget, totalDamage, profile, hitTargets);
    troop.focus = resolvedTarget;
    this.board.removeDefeated();
    this.resolveStructureOutcomes();
    for (const player of this.players) {
      player.units = player.units.filter((u) => u.hp > 0);
    }
    return totalDamage;
  }
  startBasicAttackAnimation(attacker, target, profile, healing = false) {
    const ranged = attacker.stats.attackStyle === 'ranged';
    const distance = Math.hypot(target.x - attacker.x, target.y - attacker.y);
    const styles = ['swing', 'punch', 'hook', 'shove', 'stab'];
    const style = ranged ? null : profile.animation || styles[this.meleeAttackAnimationIndex++ % styles.length];
    this.board.attackAnimations.push({
      kind: ranged ? 'projectile' : 'melee',
      style,
      attacker,
      target,
      from: { x: attacker.x, y: attacker.y },
      damageType: healing ? 'heal' : profile.damageType,
      elapsed: 0,
      duration: ranged ? Math.max(0.18, Math.min(0.8, distance / 780)) : (profile.animationDuration || 0.42),
      spinRevolutions: profile.spinRevolutions || 0,
    });
  }
  spendAC(troop, amount) {
    if (amount <= 0) return;
    troop.ac -= amount;
    for (const effect of [...troop.effects].filter((active) => active.type === 'bleed')) {
      this.applyDamage(troop, effect.intensity);
      if (troop.hp <= 0) break;
    }
  }
};
