import { GAME_PARAMS } from '../../stats/constants/index.js';

const EFFECT_WEIGHTS = GAME_PARAMS.minionEffectWeights;

/** Returns the generic contribution of a unit to effects that scale by units. */
export function effectWeightOf(unitOrStats) {
  const stats = unitOrStats?.stats || unitOrStats?.dragon?.stats || unitOrStats;
  if (!stats) return 1;

  const size = stats.minionSize;
  if (size === undefined || size === null) {
    if (stats.isMinion || unitOrStats?.isMinion)
      throw new Error(`Minion ${stats.id || stats.name || 'unknown'} must declare minionSize.`);
    return 1;
  }

  const weight = EFFECT_WEIGHTS[size];
  if (!Number.isFinite(weight))
    throw new Error(`Unknown minionSize "${size}" on ${stats.id || stats.name || 'unit'}.`);
  return weight;
}

export function weightedUnitCount(units) {
  return (units || []).reduce((total, unit) => total + effectWeightOf(unit), 0);
}

export function scaleEffectByUnitWeight(amount, unit) {
  return amount * effectWeightOf(unit);
}
