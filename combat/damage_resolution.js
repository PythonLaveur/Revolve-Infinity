import { edgeDistanceBetween, isBuildingTarget, RADIUS_PER_SIZE } from './units/stats.js';
import { applyResistance } from './units/damage.js';
import { NEUTRAL_DRAGON_STATS } from '../stats/dragons/dragon.js';
import { PSYCHOLOGICAL_DAMAGE_TYPES } from '../stats/psychological_damage/index.js';
import { EFFECT_ICON_URLS } from '../assets/heroes/effect_icons.js';
import { weightedUnitCount, effectWeightOf } from './units/effect_weight.js';

export const DamageResolutionSystem = (Base) => class DamageResolutionSystem extends Base {
  applyPsychologicalDamage(target, type, rawAmount, source = null, flags = {}) {
    const config = PSYCHOLOGICAL_DAMAGE_TYPES[type];
    if (!config || !target || target.hp <= 0 || target.isNeutralDragonTarget) return 0;
    let amount = Math.max(0, Number(rawAmount) || 0);
    if (!amount) return 0;
    const effectResistance = (target.effects || []).reduce((total, effect) => total + (Number(effect.psychologicalResistanceBonus) || 0), 0);
    const psychologicalResistance = Math.max(-99, (Number(target.effectiveAttributes?.psychologicalResistance ?? target.stats?.psychologicalResistance ?? 0) || 0) + effectResistance);
    amount = (amount * 100) / (100 + psychologicalResistance);
    for (const shield of target.effects.filter((effect) => effect.type === 'shield' &&
      effect.remainingAmount > 0 && effect.shieldDamageTypes?.includes('psychological'))) {
      const absorbed = Math.min(amount, shield.remainingAmount);
      shield.remainingAmount -= absorbed;
      amount -= absorbed;
      if (shield.remainingAmount <= 0) {
        target.effects = target.effects.filter((effect) => effect !== shield);
        this.applyHeroHook(shield.sourceUnit || target, 'onEffectDepleted', target, shield);
      }
      if (amount <= 0) return 0;
    }
    target.psychologicalMeters ||= {};
    const meter = target.psychologicalMeters[type] ||= { amount: 0, sourceUnit: source };
    meter.amount = Math.min(config.maximumFractionOfMaxHp * target.maxHp, meter.amount + amount);
    if (source) meter.sourceUnit = source;
    this.syncPsychologicalMeterEffect(target, type, meter);
    if (meter.amount + 1e-8 >= config.maximumFractionOfMaxHp * target.maxHp) {
      meter.amount = 0;
      meter.burstCount = (meter.burstCount || 0) + 1;
      const threshold = config.maximumFractionOfMaxHp * target.maxHp;
      this.syncPsychologicalMeterEffect(target, type, meter);
      const burstRaw = Number.isFinite(config.burstDamageFractionOfMaxHp)
        ? target.maxHp * config.burstDamageFractionOfMaxHp
        : threshold * (config.burstDamageFractionOfThreshold || 0);
      if (burstRaw > 0) {
        const damageType = config.burstDamageType || 'magic';
        const resistance = damageType === 'physical'
          ? target.armor ?? target.stats?.armor ?? 0
          : target.magicResist ?? target.stats?.magicResist ?? 0;
        const penetration = damageType === 'physical' ? source?.flatArmorPen : source?.flatMagicPen;
        const percentPenetration = damageType === 'physical' ? source?.armorPenPercent : source?.magicPenPercent;
        const burstDamage = damageType === 'true'
          ? burstRaw
          : applyResistance(burstRaw, resistance, damageType, penetration || 0, percentPenetration || 0);
        this.applyDamage(target, burstDamage, source, {
          damageType, skipPsychologicalConversion: true,
          sourceActionType: flags.sourceActionType || `${type}-burst`,
        });
      }
      if (config.burstEffect) {
        const effect = config.burstEffect;
        target.addEffect({
          ...effect,
          id: `psychological-${type}-${effect.id || effect.type}`,
          iconUrl: effect.iconUrl || EFFECT_ICON_URLS[effect.iconKey],
          sourceUnit: source,
          sourceActionType: flags.sourceActionType || `${type}-burst`,
        });
      }
      if (config.burstEffectIconKey) {
        target.addEffect({
          id: `psychological-burst-${type}`, type: 'psychological-burst',
          displayLabel: `${config.name} burst`, category: 'debuff',
          iconKey: config.burstEffectIconKey,
          iconUrl: EFFECT_ICON_URLS[config.burstEffectIconKey],
          remainingTurns: config.charmDurationTurns, sourceUnit: source,
          sourceActionType: flags.sourceActionType || `${type}-burst`,
        });
      }
      if (Number.isFinite(config.charmDurationTurns)) {
        target.addEffect({
          id: `psychological-charm-${type}`, type: 'charm', displayLabel: `${config.name} overflow`,
          movementMultiplier: config.charmMovementMultiplier, remainingTurns: config.charmDurationTurns,
          sourceUnit: source, sourceActionType: flags.sourceActionType || `${type}-burst`,
        });
      }
      this.notifyHeroHooks('onPsychologicalDamageBurst', source, target, type, config);
    }
    return amount;
  }
  syncPsychologicalMeterEffect(target, type, meter) {
    const config = PSYCHOLOGICAL_DAMAGE_TYPES[type];
    const id = `psychological-meter-${type}`;
    const existing = target.effects.find((effect) => effect.id === id);
    if (meter.amount <= 0) {
      target.effects = target.effects.filter((effect) => effect.id !== id);
      return;
    }
    const data = {
      id, type: 'psychological-damage-meter', psychologicalDamageType: type,
      displayLabel: config.name, category: 'debuff',
      amount: meter.amount, maximum: config.maximumFractionOfMaxHp * target.maxHp,
      color: config.color, iconKey: config.iconKey, iconUrl: config.iconUrl,
      magicResistReduction: meter.amount * (config.magicResistanceReductionPerMeter || 0),
      activeUntilRemoved: true, sourceUnit: meter.sourceUnit,
      iconUrl: EFFECT_ICON_URLS[config.iconKey],
    };
    if (existing) Object.assign(existing, data);
    else target.addEffect(data);
    meter.maximum = data.maximum;
    meter.color = data.color;
    meter.iconKey = data.iconKey;
  }
  reducePsychologicalDamage(target, type, amount) {
    const meter = target?.psychologicalMeters?.[type];
    if (!meter) return 0;
    const removed = Math.min(meter.amount, Math.max(0, Number(amount) || 0));
    meter.amount -= removed;
    this.syncPsychologicalMeterEffect(target, type, meter);
    return removed;
  }
  tickPsychologicalDamage(target) {
    for (const [type, meter] of Object.entries(target?.psychologicalMeters || {})) {
      const config = PSYCHOLOGICAL_DAMAGE_TYPES[type];
      const activeCharm = target.effects.some((effect) => effect.type === 'charm' && effect.sourceUnit === meter.sourceUnit);
      if (!config || (meter.amount <= 0 && !activeCharm) || target.hp <= 0) continue;
      const amount = activeCharm ? config.maximumFractionOfMaxHp * target.maxHp : meter.amount;
      const raw = amount * config.devouringDamagePerTurnFraction;
      const damage = applyResistance(raw, target.magicResist ?? target.stats?.magicResist ?? 0, 'magic',
        meter.sourceUnit?.flatMagicPen || 0, meter.sourceUnit?.magicPenPercent || 0);
      this.applyDamage(target, damage, meter.sourceUnit, {
        damageType: 'magic', damageOverTime: true, skipPsychologicalConversion: true,
        sourceActionType: 'psychological-devouring',
      });
      this.syncPsychologicalMeterEffect(target, type, meter);
    }
  }
  psychologicalResistanceReductionFor(target) {
    return Object.entries(target?.psychologicalMeters || {}).reduce((total, [type, meter]) => {
      const config = PSYCHOLOGICAL_DAMAGE_TYPES[type];
      if (!config) return total;
      const charmed = target.effects?.some((effect) => effect.type === 'charm' && effect.sourceUnit === meter.sourceUnit);
      const amount = charmed ? config.maximumFractionOfMaxHp * target.maxHp : meter.amount;
      return total + amount * (config.magicResistanceReductionPerMeter || 0);
    }, 0);
  }
  psychologicalStatMultiplierFor(target, attribute) {
    let multiplier = 1;
    for (const [type, meter] of Object.entries(target?.psychologicalMeters || {})) {
      const config = PSYCHOLOGICAL_DAMAGE_TYPES[type];
      const penalty = config?.progressiveDebuff;
      const perFullGauge = penalty?.[`${attribute}ReductionPerFullGaugePerOpponent`];
      if (!Number.isFinite(perFullGauge)) continue;
      const maximum = config.maximumFractionOfMaxHp * target.maxHp;
      const fullGauge = maximum > 0 ? Math.max(0, Math.min(1, meter.amount / maximum)) : 0;
      const humiliated = target.effects?.some((effect) => effect.id === `psychological-${type}-${config.burstEffect?.id || ''}`);
      let attributeMultiplier;
      if (humiliated) attributeMultiplier = penalty.minimumAttributeMultiplier;
      else {
        const opponents = [...this.board.troops, ...this.board.turrets, ...this.board.towers].filter((unit) =>
          unit !== target && unit.hp > 0 && unit.team !== target.team &&
          edgeDistanceBetween(target, unit) <= penalty.radius,
        );
        const count = weightedUnitCount(opponents) * effectWeightOf(target);
        attributeMultiplier = 1 - fullGauge * perFullGauge * count;
      }
      multiplier *= Math.max(penalty.minimumAttributeMultiplier, attributeMultiplier);
    }
    return multiplier;
  }
  modifyPreMitigationDamage(target, rawAmount, source, flags = {}) {
    let amount = Math.max(0, Number(rawAmount) || 0);
    if (source && !this.activeHeroes().includes(source)) {
      const sourceResult = this.applyHeroHook(source, 'modifyPreMitigationDamage', target, amount, source, flags);
      if (sourceResult?.handled) amount = Math.max(0, sourceResult.amount);
    }
    for (const hero of this.activeHeroes()) {
      if (hero === source) continue;
      const result = this.applyHeroHook(hero, 'modifyPreMitigationDamage', target, amount, source, flags);
      if (result?.handled) amount = Math.max(0, result.amount);
    }
    return amount;
  }
  applyHealing(target, amount, source = null) {
    if (!target || target.hp <= 0 || target.isNeutralDragonTarget) return 0;
    let requestedHealing = Math.max(0, Number(amount) || 0);
    if (source && source !== target && source.team === target.team) {
      const receivedMultiplier = target.effects?.reduce((multiplier, effect) => multiplier * (effect.healingReceivedMultiplier ?? 1), 1) ?? 1;
      const bypass = Math.max(0, Math.min(1, Math.max(
        0,
        ...(target.effects || []).map((effect) => Number(effect.healingBypassFraction) || 0),
        ...(source.effects || []).map((effect) => Number(effect.healingOutputBypassFraction) || 0),
      )));
      requestedHealing *= receivedMultiplier * (1 - bypass) + bypass;
    }
    if (source && this.boundaryHealingMultiplier)
      requestedHealing *= this.boundaryHealingMultiplier(source, target);
    if (!requestedHealing) return 0;
    const hpBefore = target.hp;
    target.hp = Math.min(target.maxHp, hpBefore + requestedHealing);
    const healed = Math.max(0, target.hp - hpBefore);
    if (!healed) return 0;
    this.history.healing(source, target, healed);
    this.notifyHeroHooks('onHealingReceived', target, source, healed);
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
  resolveDeathExplosion(unit) {
    if (unit.jungleDeathExplosionResolved) return;
    const effect = unit.effects?.find((active) => active.type === 'jungle-death-explosion');
    if (!effect || !unit.maxHp || (unit.team !== 0 && unit.team !== 1)) return;
    unit.jungleDeathExplosionResolved = true;
    const stacks = Math.max(1, Number(effect.stacks) || 1);
    const damage = unit.maxHp * (Number(effect.damageFractionPerStack) || 0) * stacks;
    const radius = Math.max(0, Number(effect.radius) || 0);
    const victims = this.board.troops.filter((candidate) =>
      candidate !== unit && candidate.hp > 0 && candidate.team !== unit.team &&
      (candidate.team === 0 || candidate.team === 1) && !candidate.burrowed &&
      !candidate.stats?.isBuilding &&
      Math.hypot(candidate.x - unit.x, candidate.y - unit.y) <= radius + candidate.collisionRadius,
    );
    this.showDamageArea({ x: unit.x, y: unit.y, radius, team: unit.team });
    for (const victim of victims)
      this.applyDamage(victim, damage, unit, { damageType: 'true', skipFragile: true });
    this.addEvent(
      `${unit.stats.name} death explosion dealt ${Math.round(damage)} true damage to ${victims.length} nearby enemy unit${victims.length === 1 ? '' : 's'} (${stacks} stack${stacks === 1 ? '' : 's'}).`,
      unit.team,
    );
  }
  resolveJungleDeathHeal(unit) {
    if (unit.jungleDeathHealResolved || (unit.team !== 0 && unit.team !== 1)) return;
    const passives = unit.effects?.filter((effect) => effect.type === 'jungle-death-heal') || [];
    if (!passives.length) return;
    unit.jungleDeathHealResolved = true;
    for (const passive of passives) {
      const allies = this.board.troops.filter((candidate) =>
        candidate !== unit && candidate.team === unit.team && candidate.hp > 0 &&
        !candidate.stats?.isBuilding && !candidate.stats?.isMinion && !candidate.stats?.isNeutralMonster &&
        Math.hypot(candidate.x - unit.x, candidate.y - unit.y) <= passive.radius,
      );
      for (const ally of allies)
        this.applyHealing(ally, unit.maxHp * passive.fractionOfMaxHp, unit);
    }
  }
  tickDelayedDamage(unit) {
    if (unit.hp <= 0) return;
    for (const effect of [...unit.effects].filter((active) =>
      active.type === 'jungle-delayed-damage' || active.type === 'damage-over-time')) {
      if (unit.hp <= 0) break;
      const damageType = effect.damageType || 'true';
      const rawAmount = Number.isFinite(effect.damagePerTurnCurrentHealthFraction)
        ? unit.hp * effect.damagePerTurnCurrentHealthFraction
        : effect.tickDamage;
      const resistance = damageType === 'magic' ? unit.magicResist : damageType === 'physical' ? unit.armor : 0;
      const amount = damageType === 'true' ? rawAmount : applyResistance(rawAmount, resistance,
        damageType, damageType === 'magic' ? effect.sourceUnit?.flatMagicPen : effect.sourceUnit?.flatArmorPen,
        damageType === 'magic' ? effect.sourceUnit?.magicPenPercent : effect.sourceUnit?.armorPenPercent);
      this.applyDamage(unit, amount, effect.sourceUnit, {
        damageType,
        skipDamageAmplifiers: true,
        skipFragile: true,
        skipDamageDelay: true,
        damageOverTime: true,
      });
    }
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
    amount = Number(amount);
    if (!Number.isFinite(amount)) {
      console.error('Ignoring non-finite damage input', {
        source: source?.stats?.id || source?.stats?.name || 'unknown',
        target: target?.stats?.id || target?.stats?.name || 'unknown',
        sourceActionType: flags.sourceActionType || null,
      });
      return 0;
    }
    amount = Math.max(0, amount);
    const ranged = !flags.ignoreRanged && Boolean(flags.ranged);
    const damageResult = this.modifyIncomingDamage(target, amount, source, { ranged, flags });
    target = damageResult.target;
    amount = Number.isFinite(Number(damageResult.amount)) ? Math.max(0, Number(damageResult.amount)) : 0;
    const combatTurn = this.turns?.turnNumber;
    if (Number.isFinite(combatTurn)) {
      if (source && Number.isFinite(source.hp)) source.jungleLastCombatTurn = combatTurn;
      if (target && Number.isFinite(target.hp)) target.jungleLastCombatTurn = combatTurn;
    }
    if (!flags.skipDamageAmplifiers && (source?.team === 0 || source?.team === 1) && target?.team !== source.team) {
      const stacks = (this.players[source.team].dragonStacks.fire || 0) +
        (source.effects || []).reduce((total, effect) => total +
          (effect.elementalStackEquivalent?.element === 'fire'
            ? Math.max(0, Number(effect.elementalStackEquivalent.count) || 0)
            : 0), 0);
      const perStack = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'fire').damagePerStack;
      amount *= 1 + stacks * perStack;
    }
    if (!flags.skipDamageAmplifiers && typeof source?.skillStatMultiplier === 'function')
      amount *= source.skillStatMultiplier('damage');
    if (this.boundaryDamageMultiplier) amount *= this.boundaryDamageMultiplier(source, target);
    if (target?.isNeutralDragonTarget && flags.alsoHitsAir)
      amount *= NEUTRAL_DRAGON_STATS.aerialAttackVulnerability;
    if (isBuildingTarget(target))
      amount *= source?.stats?.buildingDamageModifier ?? 1;
    if (target?.stats?.isNeutralMonster && target.camp)
      amount *= 1 - target.camp.distanceEntityDamageReduction(target);
    const incomingAmount = Math.max(0, amount || 0);
    if (incomingAmount > 0 && source && source.team !== target?.team)
      this.notifyHeroHooks('onAttacked', target, source, incomingAmount, flags);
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
    const takeDamageResult = target.takeDamage ? target.takeDamage(amount, source, flags) : null;
    const structuredDamageResult = takeDamageResult !== null && typeof takeDamageResult === 'object'
      ? takeDamageResult
      : null;
    const healthDamageTaken = structuredDamageResult
      ? structuredDamageResult.healthDamage ?? amount
      : takeDamageResult ?? amount;
    const deferredDamage = structuredDamageResult?.deferredDamage || 0;
    if (!target.takeDamage) target.hp -= amount;
    for (const effect of effectsBeforeDamage) {
      if (target.effects?.includes(effect)) continue;
      this.applyHeroHook(effect.sourceUnit || target, 'onEffectDepleted', target, effect);
    }
    const healthDamage = Math.min(healthBefore, Math.max(0, healthBefore - target.hp));
    const shieldDamage = externalShieldAbsorbed + (structuredDamageResult
      ? structuredDamageResult.shieldAbsorbed || 0
      : Math.max(0, amount - healthDamageTaken));
    if (target?.isNeutralDragonTarget && source?.team !== undefined && incomingAmount > 0) {
      target.dragon.recordDamage(source.team);
      if (target.hp <= 0) target.dragon.markDefeated(source.team);
    }
    if (target?.stats?.isNeutralMonster && incomingAmount > 0)
      this.recordJungleMonsterDamage(target, source);
    if (healthDamage > 0) {
      target.damageBarHp = barHpBefore;
      target.damageBarUntil = Date.now() + 2200;
    }
    const attackType = flags.damageType || source?.stats?.basicAttack?.damageType || 'physical';
    this.recordDamageNumber(target, healthDamage + shieldDamage, attackType, shieldDamage > 0, flags.mitigationRatio);
    if (healthDamage > 0) this.applyHeroHook(target, 'onDamaged', healthDamage);
    if (healthDamage > 0)
      this.notifyHeroHooks('onHealthDamage', target, source, healthDamage, flags);
    if (healthDamage > 0 && !flags.skipPsychologicalConversion) {
      const sourcePassiveStats = this.heroBehaviors?.get(source?.stats?.id)?.passiveStats;
      const conversions = [
        ...(sourcePassiveStats?.psychologicalDamageConversions || []),
        ...(source?.stats?.psychologicalDamageConversions || []),
      ];
      const legacyPassionFraction = Number(source?.stats?.passive?.psychologicalDamageOnMagicFraction) || 0;
      if (legacyPassionFraction > 0)
        conversions.push({ type: 'passion', damageTypes: ['magic'], fraction: legacyPassionFraction });
      for (const effect of source?.effects || []) {
        const fraction = Number(effect.psychologicalDamageOnMagicFraction) || 0;
        if (fraction > 0) conversions.push({ type: 'passion', damageTypes: ['magic'], fraction });
      }
      for (const conversion of conversions) {
        if (conversion.damageTypes?.includes(flags.damageType) && conversion.fraction > 0)
          this.applyPsychologicalDamage(target, conversion.type, healthDamage * conversion.fraction, source, flags);
      }
    }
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
    this.history.damage(source, target, healthDamage,
      Math.max(0, incomingAmount - healthDamage - deferredDamage), healthBefore);
    if (target.hp <= 0) {
      if (!target.deathHooksResolved) {
        target.deathHooksResolved = true;
        for (const effect of [...(target.effects || [])])
          if (effect.onUnitDeathHook && effect.sourceUnit)
            this.applyHeroHook(effect.sourceUnit, effect.onUnitDeathHook, target, effect, source, flags);
      }
      for (const player of this.players || [])
        player.abilityHand.removeTemporaryBoundToUnit?.(target.id);
      const groupId = target.borrowedGroupId;
      if (groupId && !this.board.troops.some((unit) => unit.hp > 0 &&
        (unit.borrowedGroupId === groupId || unit.squadId === groupId))) {
        for (const player of this.players || [])
          player.abilityHand.removeTemporaryBoundToGroup?.(groupId);
      }
      this.resolveJungleDeathHeal(target);
      this.resolveDeathExplosion(target);
    }
    return healthDamage;
  }
};
