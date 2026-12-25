import { Effect } from '../units/effects.js';
import { CONTROL_EFFECT_TYPES, EFFECT_CATEGORIES, MOVEMENT_CONTROL_EFFECT_TYPES, normalizeEffect } from './catalog.js';

const CONTROL_EFFECTS = new Set(CONTROL_EFFECT_TYPES);
const NEGATIVE_STATUS_EFFECTS = new Set(['bleed', 'fragile']);

export function isNegativeEffect(effect) {
  if (effect.category === EFFECT_CATEGORIES.DEBUFF) return true;
  if (effect.isNegative || effect.isDebuff || effect.isControl) return true;
  if (CONTROL_EFFECTS.has(effect.type) || NEGATIVE_STATUS_EFFECTS.has(effect.type)) return true;
  if (['move-speed', 'ac-generation', 'attack-range', 'sight-range'].includes(effect.type))
    return Number(effect.multiplier) < 1;
  if (effect.type === 'defense')
    return Number(effect.armor) < 0 || Number(effect.magicResist) < 0;
  return false;
}

export function isPurgeableNegativeEffect(effect) {
  return effect?.purgeable !== false && isNegativeEffect(effect);
}

function applyTenacityDuration(unit, effect) {
  if (!Number.isFinite(effect.remainingTurns) || !isNegativeEffect(effect)) return effect;
  const tenacity = Math.max(0, Number(unit.effectiveAttributes?.tenacity ?? unit.stats?.tenacity) || 0);
  if (!tenacity) return effect;

  const exactDuration = effect.remainingTurns / (1 + tenacity / 100);
  const lowerDuration = Math.floor(exactDuration);
  const fraction = exactDuration - lowerDuration;
  // Stochastic rounding preserves the expected duration. For 1.3 turns this
  // gives 1 turn 70% of the time and 2 turns 30% of the time.
  const remainingTurns = lowerDuration + (Math.random() < fraction ? 1 : 0);
  return remainingTurns > 0 ? { ...effect, remainingTurns } : null;
}

function applyOptimismDuration(unit, effect) {
  if (!Number.isFinite(effect.remainingTurns) || effect.category !== EFFECT_CATEGORIES.BUFF) return effect;
  const optimism = Math.max(0, Number(unit.effectiveAttributes?.optimism ?? unit.stats?.optimism) || 0);
  if (!optimism) return effect;
  const duration = effect.remainingTurns * (1 + optimism / 100);
  const lower = Math.floor(duration);
  const remainingTurns = lower + (Math.random() < duration - lower ? 1 : 0);
  return remainingTurns > 0 ? { ...effect, remainingTurns } : null;
}

function applyTemporaryBuffAmplification(unit, effect) {
  if (!effect || effect.type === 'buff-amplification' || effect.category !== EFFECT_CATEGORIES.BUFF) return effect;
  const amplification = (unit.effects || [])
    .filter((active) => active.type === 'buff-amplification' && active.amount > 0)
    .reduce((total, active) => total + active.amount, 0);
  if (amplification <= 0) return effect;
  const multiplier = 1 + amplification;
  const adjusted = { ...effect };
  for (const key of [
    'amount', 'remainingAmount', 'shieldAmount', 'armor', 'magicResist', 'heal', 'healAmount',
    'flatArmorPenetrationBonus', 'flatMagicPenetrationBonus', 'armorPenPercent', 'magicPenPercent',
    'energyGeneration',
  ]) {
    if (Number.isFinite(adjusted[key]) && adjusted[key] > 0) adjusted[key] *= multiplier;
  }
  if (adjusted.flatStatModifiers) {
    adjusted.flatStatModifiers = { ...adjusted.flatStatModifiers };
    for (const [key, value] of Object.entries(adjusted.flatStatModifiers))
      if (Number.isFinite(value) && value > 0) adjusted.flatStatModifiers[key] = value * multiplier;
  }
  for (const key of ['multiplier', 'healingReceivedMultiplier', 'shieldReceivedMultiplier', 'damageMultiplier'])
    if (key !== 'multiplier' || adjusted.type !== 'move-speed')
      if (Number.isFinite(adjusted[key]) && adjusted[key] > 1)
        adjusted[key] = 1 + (adjusted[key] - 1) * multiplier;
  return adjusted;
}

function syncMovementControl(unit) {
  unit.stunned = unit.effects.some((effect) => MOVEMENT_CONTROL_EFFECT_TYPES.includes(effect.type));
  unit.rooted = unit.effects.some((effect) => effect.type === 'root');
  const charm = unit.effects.find((effect) => effect.type === 'charm');
  unit.charmed = Boolean(charm);
  unit.charmTarget = charm?.sourceUnit || null;
}

const EFFECT_APPLICATION_FIELDS = new Set(['id', 'stacks', 'refreshOnly', 'stacking']);

function sameValue(left, right) {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) || Array.isArray(right))
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((value, index) => sameValue(value, right[index]));
  const leftPrototype = Object.getPrototypeOf(left);
  const rightPrototype = Object.getPrototypeOf(right);
  if (leftPrototype !== Object.prototype || rightPrototype !== Object.prototype) return false;
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return leftKeys.length === rightKeys.length && leftKeys.every((key) => Object.hasOwn(right, key) && sameValue(left[key], right[key]));
}

function sameStackCharacteristics(existing, incoming) {
  const keys = new Set([...Object.keys(existing), ...Object.keys(incoming)]);
  for (const key of keys) {
    if (EFFECT_APPLICATION_FIELDS.has(key)) continue;
    if (!sameValue(existing[key], incoming[key])) return false;
  }
  return true;
}

/** Shared lifecycle for temporary effects applied to units. */
export class EffectSystem {
  static remove(unit, predicate) {
    if (!unit || typeof predicate !== 'function') return 0;
    const removed = unit.effects.filter(predicate);
    if (!removed.length) return 0;
    unit.effects = unit.effects.filter((effect) => !predicate(effect));
    syncMovementControl(unit);
    return removed.length;
  }
  static cleanse(unit, predicate = isPurgeableNegativeEffect, onRemoved = null) {
    if (!unit) return 0;
    const removed = unit.effects.filter(predicate);
    unit.effects = unit.effects.filter((effect) => !predicate(effect));
    syncMovementControl(unit);
    for (const effect of removed) onRemoved?.(effect);
    return removed.length;
  }
  static reduceControlDurations(unit, turns, onRemoved = null) {
    if (!unit || !Number.isFinite(turns) || turns <= 0) return { reduced: 0, removed: 0 };
    let reduced = 0;
    let removed = 0;
    unit.effects = unit.effects.filter((effect) => {
      if ((!effect.isControl && !CONTROL_EFFECTS.has(effect.type)) || !Number.isFinite(effect.remainingTurns)) return true;
      if (effect.remainingTurns <= turns) {
        removed += 1;
        onRemoved?.(effect);
        return false;
      }
      effect.remainingTurns -= turns;
      reduced += 1;
      return true;
    });
    return { reduced, removed };
  }

  static apply(unit, data) {
    if (unit?.isNeutralDragonTarget) return false;
    const normalizedData = applyTemporaryBuffAmplification(unit, normalizeEffect(data));
    const tenacityAdjusted = applyTenacityDuration(unit, normalizedData);
    let adjustedData = tenacityAdjusted && applyOptimismDuration(unit, tenacityAdjusted);
    if (!adjustedData) return false;
    if (adjustedData.type === 'confused') adjustedData = {
      ...adjustedData,
      confusionOrigin: adjustedData.confusionOrigin || { x: unit.x, y: unit.y },
      confusionAngle: Number.isFinite(adjustedData.confusionAngle) ? adjustedData.confusionAngle : (unit.facing || 0),
      confusionPhase: Number.isFinite(adjustedData.confusionPhase) ? adjustedData.confusionPhase : 0,
    };
    if (isNegativeEffect(adjustedData) && unit.effects.some((effect) =>
      effect.debuffImmunity && (effect.remainingAmount > 0 || effect.activeUntilRemoved),
    )) return false;
    if (CONTROL_EFFECTS.has(adjustedData.type) && unit.effects.some((effect) =>
      effect.controlImmunity && (effect.remainingAmount > 0 || effect.activeUntilRemoved),
    )) return false;
    if (['shield', 'momentum-shield'].includes(adjustedData.type) && adjustedData.sourceUnit && adjustedData.sourceUnit !== unit && adjustedData.sourceUnit.team === unit.team) {
      const receivedMultiplier = unit.effects.reduce((multiplier, effect) => multiplier * (effect.shieldReceivedMultiplier ?? 1), 1);
      if (receivedMultiplier < 1) adjustedData = { ...adjustedData, remainingAmount: (adjustedData.remainingAmount ?? adjustedData.amount ?? 0) * receivedMultiplier };
    }
    if (adjustedData.type === 'root') {
      unit.rooted = true;
      unit.waypoints = [];
      unit.dashingTo = null;
    }
    if (MOVEMENT_CONTROL_EFFECT_TYPES.includes(adjustedData.type)) {
      unit.stunned = true;
      unit.focus = null;
      unit.waypoints = [];
      unit.dashingTo = null;
    }
    if (adjustedData.type === 'charm') {
      unit.focus = null;
      unit.waypoints = [];
      unit.dashingTo = null;
    }
    const existing = unit.effects.find((effect) =>
      effect.id === adjustedData.id && sameStackCharacteristics(effect, adjustedData),
    );
    let appliedEffect;
    if (existing && adjustedData.refreshOnly) {
      Object.assign(existing, adjustedData, { stacks: existing.stacks || 1 });
      appliedEffect = existing;
    } else if (existing && (
      adjustedData.stacking === 'add' ||
      adjustedData.statModifiers || adjustedData.type === 'move-speed'
    )) {
      const stacks = (Number(existing.stacks) || 1) + (Number(adjustedData.stacks) || 1);
      const maxStacks = Number(adjustedData.maxStacks || existing.maxStacks);
      Object.assign(existing, adjustedData, { stacks: Number.isFinite(maxStacks) ? Math.min(maxStacks, stacks) : stacks });
      appliedEffect = existing;
    } else if (existing) {
      Object.assign(existing, adjustedData);
      appliedEffect = existing;
    } else {
      appliedEffect = new Effect(adjustedData);
      unit.effects.push(appliedEffect);
    }
    const activeCharm = unit.effects.find((effect) => effect.type === 'charm');
    unit.charmed = Boolean(activeCharm);
    unit.charmTarget = activeCharm?.sourceUnit || null;
    unit.game?.history?.effectApplied(unit, adjustedData);
    if (
      appliedEffect?.sourceUnit &&
      appliedEffect.sourceUnit.team !== unit.team &&
      isNegativeEffect(appliedEffect)
    ) unit.game?.notifyHeroHooks?.('onHostileEffectApplied', unit, appliedEffect, appliedEffect.sourceUnit);
    else if (appliedEffect?.sourceUnit && appliedEffect.sourceUnit.team === unit.team && appliedEffect.sourceUnit !== unit && !isNegativeEffect(appliedEffect))
      unit.game?.notifyHeroHooks?.('onBeneficialEffectApplied', unit, appliedEffect, appliedEffect.sourceUnit);
    return appliedEffect;
  }

  static tickTurns(unit) {
    unit.effects = unit.effects.filter((effect) => effect.tick());
    syncMovementControl(unit);
  }

  static tickTime(unit, seconds) {
    unit.effects = unit.effects.filter((effect) => {
      if (effect.remainingSeconds === undefined) return true;
      effect.remainingSeconds -= seconds;
      return effect.remainingSeconds > 0;
    });
    syncMovementControl(unit);
  }
}
