import { edgeDistanceBetween, isBuildingTarget, RADIUS_PER_SIZE } from '../units/stats.js';
import { applyResistance } from '../units/damage.js';
import { NEUTRAL_DRAGON_STATS } from '../data/stats/neutral_dragon.js';

export const DamageResolutionSystem = (Base) => class DamageResolutionSystem extends Base {
  applyHealing(target, amount, source = null) {
    if (!target || target.hp <= 0 || target.isNeutralDragonTarget) return 0;
    const requestedHealing = Math.max(0, Number(amount) || 0);
    if (!requestedHealing) return 0;
    const hpBefore = target.hp;
    target.hp = Math.min(target.maxHp, hpBefore + requestedHealing);
    const healed = Math.max(0, target.hp - hpBefore);
    if (!healed) return 0;
    this.history.healing(source, target, healed);
    if (Number.isFinite(target?.x) && Number.isFinite(target?.y)) {
      this.damageNumbers.push({
        kind: 'healing',
        x: target.x,
        y: target.y - (target.radius || target.collisionRadius || RADIUS_PER_SIZE),
        amount: Math.max(1, Math.round(healed)),
        createdAt: Date.now(),
      });
      if (this.damageNumbers.length > 80) this.damageNumbers.splice(0, this.damageNumbers.length - 80);
    }
    return healed;
  }

  recordDamageNumber(target, amount, damageType, shield, intensity = 1) {
    const displayedDamage = Math.round(amount);
    if (displayedDamage <= 0 || !Number.isFinite(target?.x) || !Number.isFinite(target?.y)) return;
    this.damageNumbers.push({
      x: target.x,
      y: target.y - (target.radius || target.collisionRadius || RADIUS_PER_SIZE),
      amount: displayedDamage,
      damageType,
      shield,
      intensity: Number.isFinite(intensity) ? Math.max(0.12, Math.min(1, intensity)) : 1,
      createdAt: Date.now(),
      direction: Math.random() < 0.5 ? -1 : 1,
    });
    if (this.damageNumbers.length > 80) this.damageNumbers.splice(0, this.damageNumbers.length - 80);
  }
  modifyIncomingDamage(target, amount, source, context) {
    const state = { target, amount, modifiers: [] };
    for (const hero of this.activeHeroes()) {
      const result = this.applyHeroHook(hero, 'modifyIncomingDamage', state.target, state.amount, source, context);
      if (!result?.handled) continue;
      state.target = result.target;
      state.amount = result.amount;
      state.modifiers.push(result.owner || hero);
    }
    return state;
  }
  resolveStructureOutcomes() {
    for (const turret of this.board.turrets) {
      if (turret.hp > 0 || this.scoredTurrets.has(turret)) continue;
      this.scoredTurrets.add(turret);
      const scoringTeam = 1 - turret.team;
      this.score[scoringTeam] += 1;
      this.addEvent(
        `${this.teamName(scoringTeam)} destroyed a ${this.teamName(turret.team)} ${turret.layer} turret (+1 point).`,
        scoringTeam,
      );
    }
    for (const base of this.board.towers) {
      if (base.hp <= 0 && this.winner === null) {
        this.winner = 1 - base.team;
        this.addEvent(
          `${this.teamName(this.winner)} destroyed the ${this.teamName(base.team)} base and wins the game!`,
          this.winner,
        );
      }
    }
  }
  applyDamage(target, amount, source = null, flags = {}) {
    const ranged = !flags.ignoreRanged && Boolean(flags.ranged);
    const damageResult = this.modifyIncomingDamage(target, amount, source, { ranged, flags });
    target = damageResult.target;
    amount = damageResult.amount;
    if ((source?.team === 0 || source?.team === 1) && target?.team !== source.team) {
      const stacks = this.players[source.team].dragonStacks.fire;
      const perStack = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'fire').damagePerStack;
      amount *= 1 + stacks * perStack;
    }
    if (typeof source?.skillStatMultiplier === 'function')
      amount *= source.skillStatMultiplier('damage');
    if (target?.isNeutralDragonTarget && flags.alsoHitsAir)
      amount *= NEUTRAL_DRAGON_STATS.aerialAttackVulnerability;
    if (isBuildingTarget(target))
      amount *= source?.stats?.buildingDamageModifier ?? 1;
    const incomingAmount = Math.max(0, amount || 0);
    if (!flags.skipDamageMitigationHooks && ranged) {
      for (const hero of damageResult.modifiers)
        this.applyHeroHook(hero, 'onDamageMitigated', amount, source);
    }
    let externalShieldAbsorbed = 0;
    if (source && target?.stats && !target.isNeutralDragonTarget) {
      for (const domeOwner of this.board.troops) {
        if (domeOwner.hp <= 0 || domeOwner.team !== target.team) continue;
        const dome = domeOwner.effects.find(
          (effect) => effect.type === 'protective-dome' && effect.remainingAmount > 0,
        );
        if (!dome || edgeDistanceBetween(domeOwner, target) > dome.radius)
          continue;
        const sourceRange = flags.ranged ? Infinity : (source.stats?.range ?? source.range ?? 0);
        if (
          source.team === target.team ||
          sourceRange < 80 ||
          edgeDistanceBetween(domeOwner, source) <= dome.radius
        )
          continue;
        const absorbed = Math.min(amount, dome.remainingAmount);
        dome.remainingAmount -= absorbed;
        amount -= absorbed;
        externalShieldAbsorbed += absorbed;
        if (amount <= 0) {
          const damageType = flags.damageType || source?.stats?.basicAttack?.damageType || 'physical';
          this.recordDamageNumber(target, externalShieldAbsorbed, damageType, true, flags.mitigationRatio);
          this.history.damage(source, target, 0, incomingAmount, target.hp);
          return 0;
        }
      }
    }
    const healthBefore = Math.max(0, target.hp);
    const barHpBefore = Math.max(target.damageBarHp ?? healthBefore, healthBefore);
    const effectsBeforeDamage = [...(target.effects || [])];
    const healthDamageTaken = target.takeDamage ? target.takeDamage(amount) : amount;
    if (!target.takeDamage) target.hp -= amount;
    for (const effect of effectsBeforeDamage) {
      if (target.effects?.includes(effect)) continue;
      this.applyHeroHook(effect.sourceUnit || target, 'onEffectDepleted', target, effect);
    }
    const healthDamage = Math.min(healthBefore, Math.max(0, healthBefore - target.hp));
    const shieldDamage = externalShieldAbsorbed + Math.max(0, amount - healthDamageTaken);
    if (target?.isNeutralDragonTarget && source?.team !== undefined && incomingAmount > 0) {
      target.dragon.recordDamage(source.team);
      if (target.hp <= 0) target.dragon.markDefeated(source.team);
    }
    if (healthDamage > 0) {
      target.damageBarHp = barHpBefore;
      target.damageBarUntil = Date.now() + 2200;
    }
    const attackType = flags.damageType || source?.stats?.basicAttack?.damageType || 'physical';
    this.recordDamageNumber(target, healthDamage + shieldDamage, attackType, shieldDamage > 0, flags.mitigationRatio);
    if (healthDamage > 0) this.applyHeroHook(target, 'onDamaged', healthDamage);
    if (healthDamage > 0)
      this.notifyHeroHooks('onHealthDamage', target, source, healthDamage, flags);
    const minionAttack = Boolean(
      source?.isMinion ||
      source?.isClone ||
      source?.isSummon ||
      source?.stats?.isMinion ||
      source?.stats?.isSummon,
    );
    if (
      (ranged || minionAttack) &&
      amount > 0 &&
      !flags.skipFragile &&
      target.hp > 0 &&
      target.effects?.some((effect) => effect.type === 'fragile')
    ) {
      const raw = target.hp * (minionAttack ? 0.01 : 0.05);
      const resistance = Math.max(0, target.magicResist ?? target.stats?.magicResist ?? 0);
      const penetration = source?.magicPenPercent ?? source?.stats?.magicPenPercent ?? 0;
      const fragileDamage = applyResistance(raw, resistance, 'magic', 0, penetration);
      this.applyDamage(target, fragileDamage, source, {
        skipFragile: true,
        skipDamageMitigationHooks: true,
        ignoreRanged: true,
        damageType: 'magic',
        mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, fragileDamage / raw)) : 1,
      });
    }
    this.history.damage(source, target, healthDamage, Math.max(0, incomingAmount - healthDamage), healthBefore);
    return healthDamage;
  }
};
