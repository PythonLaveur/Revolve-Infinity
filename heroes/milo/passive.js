import { HERO_STATS } from '../../stats/heroes/milo/index.js';

export const heroId = 'milo';

export function onHealingReceived(game, milo, target, source, healed) {
  if (source !== milo || healed <= 0 || !target) return;
  const meters = target.psychologicalMeters || {};
  for (const [type, meter] of Object.entries(meters))
    game.reducePsychologicalDamage(target, type, healed * HERO_STATS.passivePsychologicalCleanseFraction);
}

export default function createPassiveBehavior() {
  return { onHealingReceived };
}
