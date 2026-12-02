import STATS from '../../../data/jungle/monsters/unspoken.js';
import { rewardCampClear } from '../rewards.js';

export default {
  onDamaged({ monster }) {
    const settings = STATS.invisibility;
    if (settings && monster.nextInvisibleTrigger && monster.hp / monster.maxHp < settings.threshold) {
      monster.isUntargetable = true;
      monster.invisibleTurns = settings.turns;
      monster.nextInvisibleTrigger = false;
    }
  },
  afterAttack({ monster }) { monster.isUntargetable = false; },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
