import { CombatUnit } from './combat_unit.js';
import { collisionRadiusOf, distanceToCollisionCapsule, edgeDistanceBetween, isBuildingTarget, RADIUS_PER_SIZE } from './stats.js';
import { isDestructibleObstacle } from './obstacle_rules.js';
import { NEUTRAL_DRAGON_STATS } from '../../stats/dragons/dragon.js';
import { academyDerivedAttributeModifiers } from '../../academy/academy.js';
import { MOVEMENT_CONTROL_EFFECT_TYPES } from '../effects/catalog.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';
import { boundaryZonePriorityMultiplier } from '../../map/boundary_zones.js';
import { movementTypeOf } from './movement_mode.js';

let nextUnitId = 1;

function edgeDistanceFrom(source, target, position = source) {
  if (target?.collisionShape?.type === 'capsule')
    return Math.max(0, distanceToCollisionCapsule(position, target) - collisionRadiusOf(source));
  return Math.max(0,
    Math.hypot(position.x - target.x, position.y - target.y) - collisionRadiusOf(source) - collisionRadiusOf(target));
}

export function aggroAdjustedDistance(source, target, position = source) {
  const distance = Math.hypot(position.x - target.x, position.y - target.y);
  const aggro = Number(target?.aggro ?? target?.stats?.aggro ?? 1);
  const sourcePriority = Number(source?.targetPriorityMultipliers?.get?.(target?.id) ?? 1);
  const arenaPriority = boundaryZonePriorityMultiplier(source?.game?.board, source, target, position);
  return distance / Math.max(0.01, (Number.isFinite(aggro) ? aggro : 1) * arenaPriority *
    (Number.isFinite(sourcePriority) ? sourcePriority : 1));
}

export class Troop extends CombatUnit {
  constructor(stats, team, x, y) {
    super();
    if (!['melee', 'ranged', 'none'].includes(stats?.attackStyle))
      throw new Error(`Troop ${stats?.id || stats?.name || 'unknown'} must declare an attackStyle (melee, ranged, or none).`);
    this.id = `unit-${nextUnitId++}`;
    this.stats = stats;
    if (this.stats.aggro === undefined || this.stats.aggro === null) this.stats.aggro = 1;
    if (!Number.isFinite(this.stats.criticalChance)) this.stats.criticalChance = 0;
    if (!Number.isFinite(this.stats.criticalDamage)) this.stats.criticalDamage = 0;
    if (!Number.isFinite(this.stats.tenacity)) this.stats.tenacity = 0;
    if (this.stats.size === undefined || this.stats.size === null)
      this.stats.size = this.stats.isMinion || this.stats.isDrone || this.stats.isSummon ? 0.5 : 1;
    this.size = this.stats.size;
    this.aggro = this.stats.aggro;
    this.team = team;
    this.x = x;
    this.y = y;
    this.hp = stats.hp;
    this.maxHp = stats.hp;
    this.ac = stats.initialAC;
    this.initialAC = stats.initialAC;
    this.spawnTurns = stats.spawnIntervalTurns ?? null;
    this.energy = Number.isFinite(stats.startingEnergy) ? Math.max(0, stats.startingEnergy) : 0;
    this.energyIdleTurns = 0;
    this.energyGeneratedThisTurn = false;
    this.momentum = { x: 0, y: 0 };
    this.momentumConversionRate = Number.isFinite(stats.momentumConversionRate)
      ? Math.max(0, stats.momentumConversionRate)
      : GAME_PARAMS.momentum.defaultConversionRate;
    this.momentumDecayRate = Number.isFinite(stats.momentumDecayRate)
      ? Math.max(0, Math.min(1, stats.momentumDecayRate))
      : GAME_PARAMS.momentum.defaultDecayRate;
    this.momentumMaximum = Number.isFinite(stats.momentumMaximum)
      ? Math.max(0, stats.momentumMaximum)
      : GAME_PARAMS.momentum.defaultMaximum;
    this.momentumWaypoints = null;
    this.momentumDisplacementActive = false;
    this.momentumConversionRateBonus = 0;
    this.hoovering = false;
    this.airborne = false;
    this.knockbackImmune = false;
    this.movementRemaining = stats.movement;
    this.stunned = true;
    this.waypoints = [];
    this.facing = team === 0 ? Math.PI : 0;
  }
  isMoving() {
    return Boolean(
      (this.waypoints && this.waypoints.length > 0) ||
      (this.knockbackWaypoints && this.knockbackWaypoints.length > 0) ||
      (this.momentumWaypoints && this.momentumWaypoints.length > 0),
    );
  }
  get attackRange() {
    return this.effects
      .filter((effect) => effect.type === 'attack-range')
      .reduce((range, effect) => range * effect.multiplier, this.stats.range);
  }
  get mass() {
    const value = Number.isFinite(this._massOverride) ? this._massOverride : this.stats?.mass;
    return Number.isFinite(value) ? Math.max(0.1, value) : 1;
  }
  set mass(value) {
    this._massOverride = Number.isFinite(value) ? Math.max(0.1, value) : undefined;
  }
  attackRangeAgainst(target, position = this) {
    const bonus = this.game?.applyHeroHook?.(this, 'basicAttackRangeBonus', target, position);
    return this.attackRange + (Number.isFinite(bonus) ? bonus : 0);
  }
  attackRangeSearchMaximumAgainst(target) {
    const bonus = this.game?.applyHeroHook?.(this, 'basicAttackRangeSearchBonus', target);
    return this.attackRange + (Number.isFinite(bonus) ? Math.max(0, bonus) : 0);
  }
  attackDistanceFrom(target, position = this) {
    return edgeDistanceFrom(this, target, position);
  }
  shouldSeekPreferredAttackPosition(target) {
    return Boolean(this.game?.applyHeroHook?.(this, 'shouldSeekPreferredAttackPosition', target));
  }
  isPreferredAttackPosition(target, position = this) {
    return Boolean(this.game?.applyHeroHook?.(this, 'isPreferredAttackPosition', target, position));
  }
  attackStyleAgainst(target, position = this) {
    const style = this.game?.applyHeroHook?.(this, 'basicAttackStyle', target, position);
    return style === 'ranged' || style === 'melee' ? style : this.stats.attackStyle;
  }
  get sightRange() {
    const baseSight = this.stats.isNeutralMonster && this.camp
      ? this.camp.radius
      : this.stats.sight;
    return this.effects
      .filter((effect) => effect.type === 'sight-range')
      .reduce((range, effect) => range * effect.multiplier, baseSight);
  }
  get magicPenPercent() {
    const bonus = this.effects
      .filter((effect) => effect.type === 'magic-penetration' || effect.type === 'jungle-penetration')
      .reduce((total, effect) => total + (effect.amount || effect.magicPenPercent || 0), 0);
    return Math.max(0, Math.min(100, (this.stats.magicPenPercent || 0) + bonus)) * this.penetrationEffectivenessMultiplier;
  }
  get armorPenPercent() {
    return Math.max(0, Math.min(100, (this.stats.percentPen || 0) + this.effects
      .filter((effect) => effect.type === 'jungle-penetration')
      .reduce((total, effect) => total + (effect.armorPenPercent || 0), 0))) * this.penetrationEffectivenessMultiplier;
  }
  get penetrationEffectivenessMultiplier() {
    return this.effects.reduce((multiplier, effect) => multiplier * (effect.penetrationEffectivenessMultiplier ?? 1), 1);
  }
  get flatArmorPen() {
    const bonus = this.effects.reduce((sum, effect) => sum + (effect.flatArmorPenetrationBonus || 0), 0);
    return ((this.stats.flatArmorPen || 0) + (this.stats.energyPenPerPoint || 0) * this.energy + bonus - (this.game?.junglePenetrationPenaltyFor?.(this, 'flatArmorPenetrationReduction') || 0)) * this.penetrationEffectivenessMultiplier;
  }
  get flatMagicPen() {
    const bonus = this.effects.reduce((sum, effect) => sum + (effect.flatMagicPenetrationBonus || 0), 0);
    return ((this.stats.flatMagicPen || 0) + (this.stats.energyPenPerPoint || 0) * this.energy + bonus - (this.game?.junglePenetrationPenaltyFor?.(this, 'flatMagicPenetrationReduction') || 0)) * this.penetrationEffectivenessMultiplier;
  }
  get armor() {
    return this.effectiveAttributes.armor;
  }
  get magicResist() {
    const psychologicalReduction = this.game?.psychologicalResistanceReductionFor?.(this) || 0;
    return this.effectiveAttributes.magicResist - psychologicalReduction;
  }
  get movementSpeedMultiplier() {
    const speedEffects = this.skillStatMultiplier('movement');
    const charmMultiplier = this.effects.filter((effect) => effect.type === 'charm')
      .reduce((multiplier, effect) => multiplier * (Number(effect.movementMultiplier) || 1), 1);
    const momentumBonus = this.effects
      .filter((effect) => effect.type === 'momentum-shield')
      .reduce((bonus, effect) => {
        const maxBonus = effect.maxSpeedBonus || 0.5;
        const maximum = Math.max(0.01, this.momentumMaximum);
        const distance = this.momentumMagnitude;
        return Math.max(bonus, Math.min(maxBonus, (distance / maximum) * maxBonus));
      }, 0);
    const teamSpeedBonus = this.game?.teamMovementSpeedMultiplier?.(this) ?? 1;
    return speedEffects * charmMultiplier * (1 + momentumBonus) * teamSpeedBonus;
  }
  get effectiveAttributes() {
    const buffs = NEUTRAL_DRAGON_STATS.teamBuffs;
    const teamStacks = this.game?.players?.[this.team]?.dragonStacks || {};
    const equivalentStacks = (element) => this.effects.reduce((total, effect) =>
      total + (effect.elementalStackEquivalent?.element === element
        ? Math.max(0, Number(effect.elementalStackEquivalent.count) || 0)
        : 0), 0);
    const fire = buffs.find((buff) => buff.id === 'fire');
    const fireMultiplier = 1 + ((teamStacks.fire || 0) + equivalentStacks('fire')) * (fire?.damagePerStack || 0);
    const damageMultiplier = fireMultiplier * this.skillStatMultiplier('damage');
    const water = buffs.find((buff) => buff.id === 'water');
    const prePassive = this.prePassiveAttributes;
    const attributes = { ...prePassive };
    // All upgrade passives read this same snapshot. This keeps their result
    // independent of application order and prevents passive chains.
    const derived = academyDerivedAttributeModifiers(this.stats.academyUpgradeIds, prePassive, this);
    for (const [attribute, bonus] of Object.entries(derived.additive))
      if (Number.isFinite(attributes[attribute])) attributes[attribute] += bonus;
    for (const [attribute, multiplier] of Object.entries(derived.multiplicative))
      if (Number.isFinite(attributes[attribute])) attributes[attribute] *= multiplier;
    const flat = (attribute) => this.effects.reduce((sum, effect) => sum + (Number(effect.flatStatModifiers?.[attribute]) || 0), 0);
    return {
      ...this.stats,
      ...attributes,
      atk: attributes.atk * damageMultiplier * (this.game?.psychologicalStatMultiplierFor?.(this, 'atk') || 1) + flat('atk'),
      apt: attributes.apt * damageMultiplier * (this.game?.psychologicalStatMultiplierFor?.(this, 'apt') || 1) + flat('apt'),
      force: attributes.force * (this.game?.psychologicalStatMultiplierFor?.(this, 'force') || 1),
      damageMultiplier,
      healthRegenPerTurn: (teamStacks.water || 0) * (water?.maxHealthRegenPerStack || 0),
      airStacks: teamStacks.air || 0,
    };
  }
  get prePassiveAttributes() {
    const earthStacks = (this.game?.players?.[this.team]?.dragonStacks?.earth || 0) + this.effects.reduce((total, effect) =>
      total + (effect.elementalStackEquivalent?.element === 'earth'
        ? Math.max(0, Number(effect.elementalStackEquivalent.count) || 0)
        : 0), 0);
    const earthBuff = NEUTRAL_DRAGON_STATS.teamBuffs.find((buff) => buff.id === 'earth');
    const defense = this.effects.filter((effect) => effect.type === 'defense');
    const defenseValue = (effect, attribute) => {
      const base = effect[attribute] || 0;
      if (!effect.conditionalRadius || !effect.isolatedMultiplier) return base;
      const nearbyAlly = this.game?.board?.troops?.some((unit) =>
        unit !== this && unit.team === this.team && unit.hp > 0 &&
        !unit.stats?.isBuilding && !unit.stats?.isMinion && !unit.stats?.isNeutralMonster &&
        Math.hypot(unit.x - this.x, unit.y - this.y) <= effect.conditionalRadius,
      );
      return base * (nearbyAlly ? 1 : effect.isolatedMultiplier);
    };
    const energyDefenseMultiplier = (this.stats.energyDefenseMultiplier || 0) * this.skillStatMultiplier('energyDefenseMultiplier');
    const energyMultiplier = 1 + this.energy * energyDefenseMultiplier;
    return {
      hp: this.stats.hp * this.skillStatMultiplier('hp'),
      atk: this.stats.atk * this.skillStatMultiplier('atk'),
      apt: this.stats.apt * this.skillStatMultiplier('apt'),
      force: this.stats.force * this.skillStatMultiplier('force'),
      movement: this.stats.movement * this.movementSpeedMultiplier,
      armor: (this.stats.armor + defense.reduce((sum, effect) => sum + defenseValue(effect, 'armor'), 0) + earthStacks * (earthBuff?.armorPerStack || 0)) * this.effects.filter((effect) => effect.type === 'armor-reduction-percent').reduce((multiplier, effect) => multiplier * Math.pow(1 - Math.max(0, Math.min(1, effect.amount || 0)), Math.max(1, effect.stacks || 1)), 1) * energyMultiplier * (this.game?.jungleRewardDefenseMultiplierFor?.(this, 'armorReductionPercent') ?? 1),
      magicResist: (this.stats.magicResist + defense.reduce((sum, effect) => sum + defenseValue(effect, 'magicResist'), 0) + earthStacks * (earthBuff?.magicResistPerStack || 0)) * energyMultiplier * (this.game?.jungleRewardDefenseMultiplierFor?.(this, 'magicResistReductionPercent') ?? 1),
      criticalChance: (this.stats.criticalChance || 0) * this.skillStatMultiplier('criticalChance'),
      criticalDamage: (this.stats.criticalDamage || 0) * this.skillStatMultiplier('criticalDamage'),
      tenacity: ((this.stats.tenacity || 0) * this.skillStatMultiplier('tenacity')) +
        this.effects.filter((effect) => effect.type === 'jungle-tenacity')
          .reduce((total, effect) => total + (effect.amount || 0), 0),
    };
  }
  get effectiveScalingStats() {
    const attributes = this.effectiveAttributes;
    const damageMultiplier = attributes.damageMultiplier || 1;
    return {
      ...this.stats,
      atk: attributes.atk / damageMultiplier + this.effects.reduce((sum, effect) => sum + (Number(effect.flatStatModifiers?.atk) || 0), 0) / damageMultiplier,
      apt: attributes.apt / damageMultiplier + this.effects.reduce((sum, effect) => sum + (Number(effect.flatStatModifiers?.apt) || 0), 0) / damageMultiplier,
      hp: attributes.hp,
      force: attributes.force,
    };
  }
  skillStatMultiplier(attribute) {
    const groups = new Map();
    const buffAmplification = this.effects
      .filter((effect) => effect.type === 'buff-amplification' && effect.amount > 0)
      .reduce((total, effect) => total + effect.amount, 0);
    for (const effect of this.effects) {
      let value = effect.statModifiers?.[attribute] ??
        (attribute === 'movement' && effect.type === 'move-speed' ? effect.multiplier : null);
      if (!Number.isFinite(value)) continue;
      if (value > 1 && buffAmplification > 0) value = 1 + (value - 1) * (1 + buffAmplification);
      const key = effect.modifierKey || effect.id || effect.type;
      const stacks = Math.max(1, Number(effect.stacks) || 1);
      groups.set(key, (groups.get(key) || 0) + (value - 1) * stacks);
    }
    let multiplier = 1;
    for (const bonus of groups.values()) multiplier *= Math.max(0, 1 + bonus);
    return multiplier;
  }
  movementSpeedMultiplierForSegment(from, to) {
    const effects = this.effects.filter((effect) => effect.type === 'buff-amplification' &&
      (effect.movementTowardEnemySide || effect.movementUnderEnemyTurret));
    if (!effects.length) return 1;
    const towardEnemySide = this.team === 0 ? to.x > from.x : to.x < from.x;
    const underEnemyTurret = this.game?.isInsideEnemyTurretAttackRange?.(this.team, from.x, from.y, this.collisionRadius) ||
      this.game?.isInsideEnemyTurretAttackRange?.(this.team, to.x, to.y, this.collisionRadius);
    const baseMovementBonus = effects.reduce((total, effect) => {
      if ((effect.movementTowardEnemySide && towardEnemySide) ||
          (effect.movementUnderEnemyTurret && underEnemyTurret)) {
        return total + (effect.movementBonusBase || 0) +
          (effect.movementBonusAptRatio || 0) * this.effectiveAttributes.apt;
      }
      return total;
    }, 0);
    if (baseMovementBonus <= 0) return 1;
    const amplification = 1 + effects.reduce((total, effect) => total + (effect.amount || 0), 0);
    return 1 + baseMovementBonus * amplification / Math.max(1, this.stats.movement);
  }
  get availableMovement() {
    return this.rooted ? 0 : this.movementRemaining * this.movementSpeedMultiplier;
  }
  get momentumMagnitude() {
    return Math.hypot(this.momentum.x, this.momentum.y);
  }
  get effectiveMomentumConversionRate() {
    return Math.max(0, this.momentumConversionRate + this.momentumConversionRateBonus + this.effects
      .reduce((bonus, effect) => bonus + (effect.momentumConversionRateBonus || 0), 0));
  }
  get collisionRadius() {
    return RADIUS_PER_SIZE * this.size;
  }
  canTarget(target, { allowAreaOnlyTarget = false } = {}) {
    const forcedObstacle = isDestructibleObstacle(target) && this.movementObstacleTargetId === target.id;
    if (target?.directTargetable === false && !(allowAreaOnlyTarget && target.areaDamageable) && !forcedObstacle) return false;
    if ((target?.isNeutralDragonTarget || target?.stats?.isNeutralMonster) && this.stats.targetNeutralMonsters === false) return false;
    if (target?.stats && this.stats.targetBridgeUnits === false && this.game?.isOnBridge?.(target.x, target.y)) return false;
    if (!target?.stats) return true;
    const targetType = movementTypeOf(target);
    return (this.stats.attackTypes || ['ground']).includes(targetType);
  }
  matchesPreferredTarget(target) {
    const preferredType = this.stats.preferredTargetTag || 'any';
    if (preferredType === 'building') return isBuildingTarget(target);
    if (preferredType === 'units') return !isBuildingTarget(target);
    return true;
  }
  isHeroTarget(target) {
    const stats = target?.stats;
    return Boolean(stats && !stats.isMinion && !stats.isSummon && !stats.isBuilding &&
      !stats.isNeutralMonster && !target.isNeutralDragonTarget && !target.isClone && !target.isDrone);
  }
  prioritizeEligibleTargets(targets, position = this) {
    let prioritized = targets;
    if (this.stats.basicAttack?.targetGroup === 'heroes') {
      const heroes = prioritized.filter((target) => this.isHeroTarget(target));
      if (heroes.some((target) => edgeDistanceFrom(this, target, position) <= this.sightRange))
        prioritized = heroes;
    }
    const preferredType = this.stats.preferredTargetTag || 'any';
    if (preferredType !== 'any') {
      const preferred = prioritized.filter((target) => this.matchesPreferredTarget(target));
      if (preferred.some((target) => edgeDistanceFrom(this, target, position) <= this.sightRange))
        prioritized = preferred;
    }
    return prioritized;
  }
  huntingStrategyTarget(enemies, maxRange = this.sightRange, position = this) {
    if (this.effects.some((effect) => effect.type === 'blind')) return null;
    if ((this.game?.players?.[this.team]?.huntLevel ?? 0) < 2 || this.stats.targetPreference === 'allies')
      return null;
    return (enemies || [])
      .filter((enemy) =>
        (enemy.isNeutralDragonTarget || enemy.stats?.isNeutralMonster) &&
        enemy.hp > 0 &&
        this.canTarget(enemy) &&
        edgeDistanceFrom(this, enemy, position) <= maxRange,
      )
      .sort((a, b) => aggroAdjustedDistance(this, a, position) - aggroAdjustedDistance(this, b, position))[0] || null;
  }
  eligibleTargets(enemies, position = this) {
    if (this.effects.some((effect) => effect.type === 'blind')) return [];
    if (this.stats.targetPreference === 'allies') {
      const allies = enemies.filter((unit) => unit.team === this.team && unit !== this && unit.hp > 0 && !unit.stats?.isBuilding);
      return this.prioritizeEligibleTargets(allies.filter((unit) => unit.hp < unit.maxHp), position);
    }
    const attackable = enemies.filter((enemy) => this.canTarget(enemy) &&
      (!isDestructibleObstacle(enemy) || this.movementObstacleTargetId === enemy.id));
    return this.prioritizeEligibleTargets(attackable, position);
  }
  selectTarget(enemies, {
    maxRange = this.sightRange,
    fallbackTarget = null,
    allowOutOfRangeFallback = false,
    preferredOnly = false,
    position = this,
    dynamicAttackRange = false,
  } = {}) {
    const controlledTarget = this.effects.find((effect) => effect.manualControlDisabled && effect.linkedUnit?.hp > 0)?.linkedUnit;
    if (controlledTarget && this.eligibleTargets(enemies, position).includes(controlledTarget) &&
        (edgeDistanceFrom(this, controlledTarget, position) <= maxRange || allowOutOfRangeFallback)) return controlledTarget;
    let candidates = this.eligibleTargets(enemies, position).filter((enemy) => enemy.hp > 0);
    const huntingTarget = this.huntingStrategyTarget(enemies, maxRange, position);
    if (huntingTarget && candidates.includes(huntingTarget)) return huntingTarget;
    if (preferredOnly && (this.stats.preferredTargetTag || 'any') !== 'any')
      candidates = candidates.filter((enemy) => this.matchesPreferredTarget(enemy));
    const attackRangeBound = Math.abs(maxRange - this.attackRange) < 1e-8;
    const inRange = candidates.filter((enemy) => {
      const distance = edgeDistanceFrom(this, enemy, position);
      if (dynamicAttackRange) return distance <= maxRange && distance <= this.attackRangeAgainst(enemy);
      return distance <= (attackRangeBound ? this.attackRangeAgainst(enemy) : maxRange);
    });
    if (inRange.length) candidates = inRange;
    else if (fallbackTarget && candidates.includes(fallbackTarget)) return fallbackTarget;
    else if (!allowOutOfRangeFallback) return null;
    if (this.stats.passive?.targetSelection === 'farthest-in-range' && inRange.length)
      return candidates.sort((a, b) => edgeDistanceFrom(this, b, position) - edgeDistanceFrom(this, a, position))[0] || null;
    return candidates.sort(
      (a, b) => aggroAdjustedDistance(this, a, position) - aggroAdjustedDistance(this, b, position),
    )[0] || null;
  }
  takeDamage(amount, source = null, flags = {}) {
    let remaining = amount;
    let shieldAbsorbed = 0;
    for (const shield of this.effects.filter((effect) => (effect.type === 'shield' || effect.type === 'momentum-shield') &&
      (!effect.shieldDamageTypes || effect.shieldDamageTypes.includes(flags.damageType || 'physical')))) {
      const absorbed = Math.min(shield.remainingAmount, remaining);
      shield.remainingAmount -= absorbed;
      remaining -= absorbed;
      shieldAbsorbed += absorbed;
      if (remaining <= 0) break;
    }
    this.effects = this.effects.filter(
      (effect) =>
        (effect.type !== 'shield' && effect.type !== 'momentum-shield') || effect.remainingAmount > 0,
    );
    let deferredDamage = 0;
    const delay = this.effects.find((effect) => effect.type === 'jungle-damage-delay');
    if (remaining > 0 && delay && !flags.skipDamageDelay) {
      const duration = Math.max(1, Math.floor(delay.duration));
      deferredDamage = remaining * Math.max(0, Math.min(1, delay.fraction));
      remaining -= deferredDamage;
      if (deferredDamage > 0) {
        this._delayedDamageSequence = (this._delayedDamageSequence || 0) + 1;
        this.addEffect({
          id: `borrowed-damage-${this.id}-${this._delayedDamageSequence}`,
          type: 'jungle-delayed-damage',
          tickDamage: deferredDamage / duration,
          remainingTurns: duration,
          sourceUnit: source,
          displayLabel: 'Borrowed damage',
        });
      }
    }
    this.hp -= remaining;
    return { healthDamage: remaining, shieldAbsorbed, deferredDamage };
  }
  updateMovement(maxDistance) {
    const waypoints = this.knockbackWaypoints?.length
      ? this.knockbackWaypoints
      : this.momentumWaypoints?.length
        ? this.momentumWaypoints
        : this.waypoints;
    if (!waypoints || !waypoints.length) return false;
    let remaining = maxDistance;
    while (remaining > 0 && waypoints.length > 0) {
      const target = waypoints[0];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) this.facing = Math.atan2(dy, dx);
      if (dist <= remaining) {
        const movedX = target.x - this.x;
        const movedY = target.y - this.y;
        this.x = target.x;
        this.y = target.y;
        waypoints.shift();
        remaining -= dist;
      } else {
        const movedX = (dx / dist) * remaining;
        const movedY = (dy / dist) * remaining;
        this.x += movedX;
        this.y += movedY;
        remaining = 0;
      }
    }
    if (waypoints === this.knockbackWaypoints && !waypoints.length) this.knockbackWaypoints = null;
    if (waypoints === this.momentumWaypoints && !waypoints.length) this.momentumWaypoints = null;
    return true;
  }
  recordMovement(dx, dy) {
    const conversion = this.effectiveMomentumConversionRate;
    if (!(conversion > 0) || !(this.momentumMaximum > 0)) return;
    this.addMomentum(dx * conversion, dy * conversion);
  }
  addMomentum(dx, dy) {
    this.momentum.x += dx;
    this.momentum.y += dy;
    const magnitude = this.momentumMagnitude;
    if (magnitude > this.momentumMaximum && magnitude > 0) {
      const scale = this.momentumMaximum / magnitude;
      this.momentum.x *= scale;
      this.momentum.y *= scale;
    }
  }
  decayMomentum() {
    const factor = 1 - this.momentumDecayRate;
    this.momentum.x *= factor;
    this.momentum.y *= factor;
    if (this.momentumMagnitude < 0.001) this.clearMomentum();
  }
  clearMomentum() {
    this.momentum.x = 0;
    this.momentum.y = 0;
    this.momentumWaypoints = null;
    this.momentumDisplacementActive = false;
  }
  reset(enemies = null) {
    this.waypoints = [];
    if (enemies) this.validateFocus(enemies);
    this.turnACGainDisabled = false;
    if (this.charmed) {
      this.stunned = false;
      this.turnACGainDisabled = true;
    } else if (this.effects.some((effect) => MOVEMENT_CONTROL_EFFECT_TYPES.includes(effect.type))) {
      this.stunned = true;
      this.ac = this.initialAC;
      this.turnACGainDisabled = true;
    } else if (this.stunned) {
      this.stunned = false;
      this.ac = this.initialAC;
      this.turnACGainDisabled = true;
    } else if (!this.focus) {
      this.ac = this.initialAC;
    }
    this.movementRemaining = this.stats.movement;
    this.turnACMovementBudget = Math.max(0, Number(this.movementRemaining) || 0);
    this.turnACFocusSpendBefore = this.focus ? 0 : null;
  }
  stun() {
    this.stunned = true;
    this.focus = null;
    this.waypoints = [];
    this.dashingTo = null;
  }
  validateFocus(enemies) {
    const controlledTarget = this.effects.find((effect) => effect.manualControlDisabled && effect.linkedUnit?.hp > 0)?.linkedUnit;
    if (controlledTarget && this.eligibleTargets(enemies).includes(controlledTarget)) {
      this.focus = controlledTarget;
      return;
    }
    const hadFocus = Boolean(this.focus);
    if (
      this.focus &&
      (this.game?.players?.[this.team]?.huntLevel ?? 0) === 0 &&
      (this.focus.isNeutralDragonTarget || this.focus.stats?.isNeutralMonster)
    ) this.focus = null;
    if (
      this.focus &&
      (!enemies.includes(this.focus) ||
        this.focus.hp <= 0 ||
        (!this.stats.passive?.retainFocusWhileOutOfAttackRange &&
          this.attackDistanceTo(this.focus) > this.attackRangeAgainst(this.focus)) ||
        this.distanceToEdge(this.focus) > this.sightRange ||
        !this.eligibleTargets(enemies).includes(this.focus))
    )
      this.focus = null;
    const huntingTarget = this.huntingStrategyTarget(enemies);
    if (huntingTarget && this.eligibleTargets(enemies).includes(huntingTarget)) {
      this.focus = huntingTarget;
      return;
    }
    if (hadFocus && !this.focus) {
      this.focus = this.selectTarget(enemies, {
        maxRange: this.sightRange,
      });
    }
  }
  prepareEndTurn(enemies) {
    this.waypoints = [];
    this.validateFocus(enemies);
    if (!this.focus && !this.charmed) this.ac = this.initialAC;
  }
  updateFocus(enemies) {
    this.validateFocus(enemies);
    if (!this.focus) this.focus = this.selectTarget(enemies, { maxRange: this.attackRange });
  }
  distanceTo(other) {
    return Math.hypot(this.x - other.x, this.y - other.y);
  }
  distanceToEdge(other) {
    return edgeDistanceBetween(this, other);
  }
  attackDistanceTo(other) {
    return edgeDistanceBetween(this, other);
  }
}
