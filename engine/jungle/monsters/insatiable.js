import STATS from '../../../data/jungle/monsters/insatiable.js';
import { rewardCampClear } from '../rewards.js';

export default {
  afterHit({ monster, actualDamage }) {
    if (monster.hp > 0) monster.hp = Math.min(monster.maxHp, monster.hp + actualDamage * STATS.lifesteal);
  },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
