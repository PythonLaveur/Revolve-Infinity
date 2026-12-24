import { collisionRadiusOf } from '../units/stats.js';
import { applyResistance, scaleDamage } from '../units/damage.js';
import { movementTypeOf } from '../units/movement_mode.js';

export const AbilityResolutionSystem = (Base) => class AbilityResolutionSystem extends Base {
  tickZones() {
    this.board.visualZones = (this.board.visualZones || []).map((zone) => Number.isFinite(zone.remainingTurns)
      ? { ...zone, remainingTurns: zone.remainingTurns - 1 }
      : zone).filter((zone) => !Number.isFinite(zone.remainingTurns) || zone.remainingTurns > 0);
    // Iterate the live list: zone hooks may create chained zones while this
    // pass is resolving. Those zones must resolve their first tick now too.
    for (let zoneIndex = 0; zoneIndex < this.board.zones.length; zoneIndex++) {
      const zone = this.board.zones[zoneIndex];
      const ability = this.abilities[zone.abilityId];
      if (zone.effects?.length) {
        const dragonTarget = this.neutralDragonTargetFor(zone.team);
        const targets = [
          ...this.board.troops,
          ...this.board.turrets,
          ...this.board.towers,
          ...(dragonTarget ? [dragonTarget] : []),
        ];
        for (const target of targets) {
          if (
            target.hp <= 0 ||
            target.burrowed ||
            target.isUntargetable ||
            Math.hypot(target.x - zone.x, target.y - zone.y) > zone.radius + collisionRadiusOf(target)
          )
            continue;
          for (const fieldEffect of zone.effects) {
            if (fieldEffect.target === 'enemy-troops' && target.team === zone.team) continue;
            if (fieldEffect.target === 'ally-troops' && target.team !== zone.team) continue;
            target.addEffect({
              ...fieldEffect,
              id: `${zone.abilityId}-${zone.team}-${zone.x}-${zone.y}-${fieldEffect.type}`,
              remainingTurns: 2,
            });
          }
          target.validateFocus?.(this.targetsFor(target));
        }
        zone.remainingTurns -= 1;
        continue;
      }
      const targets = zone.affectsStructures
        ? [...this.board.troops, ...this.board.turrets, ...this.board.towers]
        : [...this.board.troops];
      const dragonTarget = this.neutralDragonTargetFor(zone.team);
      if (dragonTarget) targets.push(dragonTarget);
      const alsoHitsAir = this.board.troops.some((unit) =>
        unit.team !== zone.team && unit.hp > 0 && movementTypeOf(unit) === 'air' &&
        Math.hypot(unit.x - zone.x, unit.y - zone.y) <= zone.radius + unit.collisionRadius,
      );
      for (const target of targets) {
        if (
          target.hp <= 0 ||
          target.burrowed ||
          target.isUntargetable ||
          target.team === zone.team ||
          Math.hypot(target.x - zone.x, target.y - zone.y) > zone.radius + collisionRadiusOf(target)
        )
          continue;
        const raw =
          (ability.damagePerTurn || 0) +
          scaleDamage(
            zone.caster.effectiveScalingStats,
            zone.damagePerTurnScaling || ability.damagePerTurnScaling || {},
          );
        const damage = Math.round(
          applyResistance(
            raw * (zone.damageMultiplier || 1) *
              (!target.stats || target.isArenaStructure ? (zone.structureDamageMultiplier ?? 0.5) : 1),
            target.magicResist,
            'magic',
            0,
            zone.caster.magicPenPercent,
          ),
        );
        const healthDamage = this.applyDamage(target, damage, zone.caster, {
          ranged: true,
          damageType: 'magic',
          damageOverTime: true,
          alsoHitsAir,
          mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, target.magicResist, 'magic', 0, zone.caster.magicPenPercent) / raw)) : 1,
        });
        this.applyHeroHook(zone.caster, 'onZoneHit', zone, target, healthDamage);
        const isBuilding = target.stats?.isBuilding || target.layer || target.type === 'base';
        const chainedStructures = zone.chainedStructures || (zone.chainedStructures = new Set());
        if (zone.chainOnStructures && isBuilding && !chainedStructures.has(target)) {
          chainedStructures.add(target);
          this.applyHeroHook(zone.caster, 'chainZone', zone, target);
        }
      }
      if (zone.visualizeDamage ?? Boolean(ability.damagePerTurn > 0 || ability.damagePerTurnScaling))
        this.showDamageArea({ x: zone.x, y: zone.y, radius: zone.radius, team: zone.team });
      zone.remainingTurns -= 1;
    }
    this.board.zones = this.board.zones.filter((zone) => zone.remainingTurns > 0);
    this.board.removeDefeated();
    this.resolveStructureOutcomes();
  }
  tickStrikes() {
    for (const strike of this.board.strikes) {
      strike.remainingTurns -= 1;
      if (strike.remainingTurns > 0) continue;
      if (this.applyHeroHook(strike.caster, 'resolveDelayedStrike', strike) === true) continue;
      const data = this.abilities[strike.abilityId];
      const radius = strike.radius ?? data.radius;
      const targets = [...this.board.troops, ...this.board.turrets, ...this.board.towers];
      const dragonTarget = this.neutralDragonTargetFor(strike.team);
      if (dragonTarget) targets.push(dragonTarget);
      const alsoHitsAir = this.board.troops.some((unit) =>
        unit.team !== strike.team && unit.hp > 0 && movementTypeOf(unit) === 'air' &&
        Math.hypot(unit.x - strike.x, unit.y - strike.y) <= radius + unit.collisionRadius,
      );
      for (const target of targets) {
        if (target.hp <= 0 || target.burrowed || target.isUntargetable || target.team === strike.team) continue;
        const distance = Math.hypot(target.x - strike.x, target.y - strike.y);
        if (distance > radius + collisionRadiusOf(target)) continue;
        const atCenter = distance <= data.centerRadius;
        const raw = Math.round(
          ((data.damage || 0) + scaleDamage(strike.caster.effectiveScalingStats, data.scaling || {})) *
            (atCenter ? data.centerDamageMultiplier : 1),
        );
        const damage = Math.round(
          applyResistance(raw, target.magicResist, 'magic') *
            (!target.stats || target.isArenaStructure ? (data.structureDamageMultiplier ?? 0.5) : 1),
        );
        this.applyDamage(target, damage, strike.caster, {
          ranged: true,
          damageType: 'magic',
          alsoHitsAir,
          mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, applyResistance(raw, target.magicResist, 'magic') / raw)) : 1,
        });
        if (target.stats && !target.stats.isBuilding && !target.isNeutralDragonTarget) {
          const pushForce = (data.knockbackForce || 0) + scaleDamage(strike.caster.effectiveScalingStats, data.knockbackScaling || {});
          const push = pushForce * (atCenter ? data.centerKnockbackMultiplier : 1);
          this.knockbackTarget({ x: strike.x, y: strike.y }, target, push);
        }
      }
      this.board.impacts.push({
        kind: data.impactEffect?.kind || 'strike',
        x: strike.x,
        y: strike.y,
        radius,
        innerRadius: data.centerRadius,
        duration: data.impactEffect?.duration || 2,
        remainingSeconds: data.impactEffect?.duration || 2,
      });
      this.shakeTimer = Math.max(this.shakeTimer, data.impactEffect?.shakeSeconds || 0);
      this.addEvent(`${this.teamName(strike.team)} ${data.impactEffect?.message || `${data.name} impacts!`}`, strike.team);
      this.resolveStructureOutcomes();
    }
    this.board.strikes = this.board.strikes.filter((strike) => strike.remainingTurns > 0);
    this.board.removeDefeated();
  }
};
