import REDACTED_STATS from '../../../data/jungle/monsters/the_redacted.js';
import { rewardCampClear } from '../rewards.js';

export default {
  onDamaged({ monster }) {
    const settings = REDACTED_STATS.invisibility;
    if (settings && monster.nextInvisibleTrigger && monster.hp / monster.maxHp < settings.threshold) {
      monster.isUntargetable = true;
      monster.invisibleTurns = settings.turns;
      monster.nextInvisibleTrigger = false;
    }
  },
  afterAttack({ monster }) { monster.isUntargetable = false; },
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, REDACTED_STATS);
  },
};
