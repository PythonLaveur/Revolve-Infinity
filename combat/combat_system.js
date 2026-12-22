import { collisionRadiusOf, edgeDistanceBetween } from './units/stats.js';
import { applyResistance, scaleDamage } from './units/damage.js';
import { GAME_PARAMS } from '../stats/constants/index.js';
import { movementTypeOf } from './units/movement_mode.js';

export const CombatSystem = (Base) => class CombatSystem extends Base {
  attack(troop, target = null) {
    if (this.winner !== null || this.phase !== 'battle') return false;
    if (!troop.stats.basicAttack || troop.isDrone) return false;
    if (troop.stunned || troop.burrowed || troop.effects.some((effect) => effect.type === 'disarm')) return false;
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
    if (!targetless && troop.attackDistanceTo(resolvedTarget) > troop.attackRange) return false;
    if (
      allyHeal &&
      !enemies.some((ally) => ally.hp < ally.maxHp && troop.distanceToEdge(ally) <= troop.attackRange)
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
    this.startBasicAttackAnimation(troop, resolvedTarget, { ...profile, damageType: attackDamageType }, allyHeal);
    troop.currentBasicAttackAnimationDelaySeconds = 0;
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
    const basicAttackMultiplier = troop.skillStatMultiplier?.('basicAttackDamage') || 1;
    const raw = (scaleDamage(troop.effectiveScalingStats, profile.scaling) + targetHpBonus) *
      basicAttackMultiplier * (profile.damageMultiplier || 1) * criticalMultiplier;
    const calculateDamage = (victim) => {
      if (attackDamageType === 'true') return Math.round(raw);
      if (attackDamageType === 'mixed') {
        return Math.round(
          applyResistance(raw / 2, victim.armor ?? victim.stats?.armor ?? 0, 'physical', troop.flatArmorPen, troop.armorPenPercent) +
          applyResistance(raw / 2, victim.magicResist ?? victim.stats?.magicResist ?? 0, 'magic', troop.flatMagicPen, troop.magicPenPercent),
        );
      }
      const resistance = attackDamageType === 'magic'
        ? victim.magicResist ?? victim.stats?.magicResist ?? 0
        : victim.armor ?? victim.stats?.armor ?? 0;
      const flatPen = attackDamageType === 'physical' ? troop.flatArmorPen : troop.flatMagicPen;
      const percentPen = attackDamageType === 'magic' ? troop.magicPenPercent : troop.armorPenPercent;
      return Math.round(applyResistance(raw, resistance, attackDamageType, flatPen, percentPen));
    };
    const damageMultiplier = !resolvedTarget.stats || resolvedTarget.isArenaStructure
      ? (troop.stats.structureDamageMultiplier ?? 1)
      : 1;
    const damage = Math.round(calculateDamage(resolvedTarget) * damageMultiplier);
    this.history.reduction(troop, resolvedTarget, raw * damageMultiplier - damage);
    const splashRadius = (troop.stats.basicAttack.aoeRadius || 0) * (troop.skillStatMultiplier?.('basicAttackRadius') || 1);
    const splashCenter = profile.aoeCenter === 'attacker' ? troop : resolvedTarget;
    const hitsAir = splashRadius > 0 && this.board.troops.some((unit) =>
      unit.team !== troop.team && unit.hp > 0 && movementTypeOf(unit) === 'air' &&
      Math.hypot(unit.x - splashCenter.x, unit.y - splashCenter.y) <= splashRadius + unit.collisionRadius,
    );
    const totalDamage = this.applyDamage(resolvedTarget, damage, troop, {
      ranged: troop.stats.attackStyle === 'ranged',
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
        const splashDamage = Math.round(calculateDamage(splashTarget) * (
          !splashTarget.stats || splashTarget.isArenaStructure ? (troop.stats.structureDamageMultiplier ?? 1) : 1
        ));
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
          mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, calculateDamage(splashTarget) / raw)) : 1,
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
    attacker.facing = Math.atan2(target.y - attacker.y, target.x - attacker.x);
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
      duration: ranged
        ? distance / (profile.projectileSpeed || GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond)
        : (profile.animationDuration || 0.42),
      spinRevolutions: profile.spinRevolutions || 0,
      projectileColor: profile.projectileColor || null,
      projectileHandSide: profile.projectileHandSide || null,
      projectileHandOffset: profile.projectileHandOffset || 0,
      projectileArcOffset: profile.projectileArcOffset || 0,
      delaySeconds: (attacker.currentBasicAttackAnimationDelaySeconds || 0) + (profile.animationDelaySeconds || 0),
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
