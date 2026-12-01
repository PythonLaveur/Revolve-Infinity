import MONUMENT_STATS from '../../../data/jungle/monsters/monument_of_patience.js';
import { rewardCampClear } from '../rewards.js';

export default {
  afterHit({ target, camp }) {
    if (target.hp > 0) target.addEffect({
      id: `monument-slow-${camp.id}`,
      type: 'move-speed',
      multiplier: MONUMENT_STATS.hitSlow.multiplier,
      remainingTurns: MONUMENT_STATS.hitSlow.duration,
      isNegative: true,
      displayLabel: 'Monument slow',
    });
  },
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, MONUMENT_STATS);
  },
};
