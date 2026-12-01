import BORROWER_STATS from '../../../data/jungle/monsters/the_borrower.js';
import { rewardCampClear } from '../rewards.js';

export default {
  afterHit({ monster, actualDamage }) {
    if (monster.hp > 0)
      monster.hp = Math.min(monster.maxHp, monster.hp + actualDamage * BORROWER_STATS.lifesteal);
  },
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, BORROWER_STATS);
  },
};
