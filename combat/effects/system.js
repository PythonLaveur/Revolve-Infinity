import { Effect } from '../units/effects.js';
import { EFFECT_CATEGORIES, normalizeEffect } from './catalog.js';

const CONTROL_EFFECTS = new Set([
  'stun', 'airborne', 'knock-up', 'knockup', 'silence', 'confused',
]);
const NEGATIVE_STATUS_EFFECTS = new Set(['bleed', 'fragile']);

function isNegativeEffect(effect) {
  if (effect.category === EFFECT_CATEGORIES.DEBUFF) return true;
  if (effect.isNegative || effect.isDebuff || effect.isControl) return true;
  if (CONTROL_EFFECTS.has(effect.type) || NEGATIVE_STATUS_EFFECTS.has(effect.type)) return true;
  if (['move-speed', 'ac-generation', 'attack-range', 'sight-range'].includes(effect.type))
    return Number(effect.multiplier) < 1;
  if (effect.type === 'defense')
    return Number(effect.armor) < 0 || Number(effect.magicResist) < 0;
  return false;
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

/** Shared lifecycle for temporary effects applied to units. */
export class EffectSystem {
  static apply(unit, data) {
    if (unit?.isNeutralDragonTarget) return false;
    const normalizedData = normalizeEffect(data);
    const tenacityAdjusted = applyTenacityDuration(unit, normalizedData);
    const adjustedData = tenacityAdjusted && applyOptimismDuration(unit, tenacityAdjusted);
    if (!adjustedData) return false;
    if (['stun', 'airborne', 'knock-up', 'knockup'].includes(adjustedData.type))
      unit.resetMomentumShield?.();
    const existing = unit.effects.find((effect) => effect.id === adjustedData.id);
    if (existing && adjustedData.refreshOnly) {
      Object.assign(existing, adjustedData, { stacks: existing.stacks || 1 });
    } else if (existing && (
      adjustedData.stacking === 'add' ||
      adjustedData.statModifiers || adjustedData.type === 'move-speed'
    )) {
      const stacks = (Number(existing.stacks) || 1) + (Number(adjustedData.stacks) || 1);
      const maxStacks = Number(adjustedData.maxStacks || existing.maxStacks);
      Object.assign(existing, adjustedData, { stacks: Number.isFinite(maxStacks) ? Math.min(maxStacks, stacks) : stacks });
    } else if (existing) Object.assign(existing, adjustedData);
    else unit.effects.push(new Effect(adjustedData));
    unit.game?.history?.effectApplied(unit, adjustedData);
    return unit.effects.find((effect) => effect.id === adjustedData.id);
  }

  static tickTurns(unit) {
    unit.effects = unit.effects.filter((effect) => effect.tick());
  }

  static tickTime(unit, seconds) {
    unit.effects = unit.effects.filter((effect) => {
      if (effect.remainingSeconds === undefined) return true;
      effect.remainingSeconds -= seconds;
      return effect.remainingSeconds > 0;
    });
  }
}
