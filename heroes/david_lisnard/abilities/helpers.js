import { HERO_STATS } from '../../../stats/heroes/david_lisnard/index.js';

export function empoweredEnergy(david, data, game) {
  const minimum = data.empoweredEnergyThreshold || HERO_STATS.passive.empoweredThreshold;
  if (david.davidRecast?.abilityId === data.id) return 0;
  if (david.energy < minimum) return 0;
  const spent = david.energy;
  game.consumeEnergy(david, spent, data.id);
  return spent;
}
