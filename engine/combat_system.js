import { edgeDistanceBetween } from '../units/stats.js';
import { applyResistance, scaleDamage } from '../units/damage.js';
import { aggroAdjustedDistance } from '../units/troop.js';

export const CombatSystem = (Base) => class CombatSystem extends Base {
  fireTurrets() {
    const structures = [...this.board.turrets, ...this.board.towers];
    for (const turret of structures) {
      if (turret.hp <= 0) continue;
      if (
        turret.focus &&
        (!this.board.troops.includes(turret.focus) ||
          turret.focus.burrowed ||
          turret.focus.hp <= 0 ||
          edgeDistanceBetween(turret, turret.focus) > turret.range)
      )
        turret.focus = null;
      if (!turret.focus) {
        const targets = this.board.troops
          .filter(
            (t) =>
              t.team !== turret.team &&
              t.hp > 0 &&
              !t.burrowed &&
              !this.isOnBridge(t.x, t.y) &&
            edgeDistanceBetween(turret, t) <= turret.range,
          )
          .sort(
            (a, b) =>
              aggroAdjustedDistance(turret, a) - aggroAdjustedDistance(turret, b),
          );
        turret.focus = targets[0] || null;
      }
      if (turret.focus)
        this.board.projectiles.push({
          from: { x: turret.x, y: turret.y },
          to: turret.focus,
          source: turret,
          damage: turret.damage,
          damageType: 'mixed',
          team: turret.team,
          progress: 0,
        });
    }
  }
  attack(troop, target = null) {
    if (this.winner !== null || this.phase !== 'battle') return false;
    if (troop.stats.isBuilding || troop.isDrone) return false;
    if (troop.stunned || troop.burrowed) return false;
    const enemies = this.targetsFor(troop);
    if (target?.isNeutralDragonTarget && target.dragon === this.neutralDragon && !enemies.includes(target))
      enemies.push(target);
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
    const armorPen = profile.damageType === 'physical' ? troop.stats.flatArmorPen || 0 : 0;
    const percentPen =
      profile.damageType === 'magic' ? troop.magicPenPercent : troop.stats.percentPen || 0;
    const damage = Math.round(
      applyResistance(raw, resistance, profile.damageType, armorPen, percentPen) * damageMultiplier,
    );
    this.history.reduction(troop, resolvedTarget, raw * damageMultiplier - damage);
    const splashRadius = troop.stats.basicAttack.aoeRadius || 0;
    const hitsAir = splashRadius > 0 && this.board.troops.some((unit) =>
      unit.team !== troop.team && unit.hp > 0 && unit.stats?.movementType === 'air' &&
      Math.hypot(unit.x - resolvedTarget.x, unit.y - resolvedTarget.y) <= splashRadius + unit.collisionRadius,
    );
    const totalDamage = this.applyDamage(resolvedTarget, damage, troop, {
      ranged: troop.stats.attackStyle === 'ranged',
      damageType: profile.damageType,
      critical: isCritical,
      criticalMultiplier,
      alsoHitsAir: hitsAir,
      mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, resistance, profile.damageType, armorPen, percentPen) / raw)) : 1,
    });
    if (splashRadius > 0) {
      this.showDamageArea({
        x: resolvedTarget.x,
        y: resolvedTarget.y,
        radius: splashRadius,
        team: troop.team,
      });
      const splashTargets = [...enemies];
      const neutralTarget = this.neutralDragonTargetFor(troop.team);
      if (neutralTarget && !splashTargets.includes(neutralTarget)) splashTargets.push(neutralTarget);
      for (const splashTarget of splashTargets) {
        if (
          splashTarget === resolvedTarget ||
          !splashTarget.stats ||
          splashTarget.hp <= 0 ||
          !troop.canTarget(splashTarget) ||
          Math.hypot(splashTarget.x - resolvedTarget.x, splashTarget.y - resolvedTarget.y) >
            splashRadius
        )
          continue;
        const splashResistance =
          profile.damageType === 'magic' ? splashTarget.magicResist : splashTarget.armor;
        const splashDamage = Math.round(
          applyResistance(
            raw,
            splashResistance,
            profile.damageType,
            profile.damageType === 'physical' ? troop.stats.flatArmorPen || 0 : 0,
            profile.damageType === 'magic' ? troop.magicPenPercent : troop.stats.percentPen || 0,
          ),
        );
        this.history.reduction(troop, splashTarget, raw - splashDamage);
        this.applyDamage(splashTarget, splashDamage, troop, {
          ranged: troop.stats.attackStyle === 'ranged',
          damageType: profile.damageType,
          critical: isCritical,
          criticalMultiplier,
          alsoHitsAir: hitsAir,
          mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, splashResistance, profile.damageType, profile.damageType === 'physical' ? troop.stats.flatArmorPen || 0 : 0, profile.damageType === 'magic' ? troop.magicPenPercent : troop.stats.percentPen || 0) / raw)) : 1,
        });
      }
    }
    this.applyHeroHook(troop, 'onBasicAttack', resolvedTarget, totalDamage);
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
    const style = ranged ? null : styles[this.meleeAttackAnimationIndex++ % styles.length];
    this.board.attackAnimations.push({
      kind: ranged ? 'projectile' : 'melee',
      style,
      attacker,
      target,
      from: { x: attacker.x, y: attacker.y },
      damageType: healing ? 'heal' : profile.damageType,
      elapsed: 0,
      duration: ranged ? Math.max(0.18, Math.min(0.8, distance / 780)) : 0.42,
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
