import STATS from '../../../data/jungle/monsters/eternal_waiting.js';
import { rewardCampClear } from '../rewards.js';

export default {
  afterHit({ target, camp }) {
    if (target.hp <= 0) return;
    target.addEffect({
      id: `eternal-waiting-${camp.id}`, type: 'move-speed',
      multiplier: STATS.hitDebuff.movementMultiplier,
      remainingTurns: STATS.hitDebuff.duration, isNegative: true,
      refreshOnly: true,
      displayLabel: 'Eternal Waiting: reduced movement and AC generation',
    });
    target.addEffect({
      id: `eternal-waiting-ac-${camp.id}`, type: 'ac-generation',
      multiplier: STATS.hitDebuff.acGenerationMultiplier,
      remainingTurns: STATS.hitDebuff.duration, isNegative: true,
      displayLabel: 'Eternal Waiting: reduced movement and AC generation',
    });
  },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
