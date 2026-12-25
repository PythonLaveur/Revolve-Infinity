import { PASSIVE_STATS } from '../../stats/heroes/milo/passive.js';

export const heroId = 'milo';

export function onHealingReceived(game, milo, target, source, healed) {
  if (source !== milo || healed <= 0 || !target) return;
  const meters = target.psychologicalMeters || {};
  for (const [type, meter] of Object.entries(meters))
    game.reducePsychologicalDamage(target, type, healed * PASSIVE_STATS.psychologicalCleanseFraction);
}

export default function createPassiveBehavior() {
  return { onHealingReceived };
}
