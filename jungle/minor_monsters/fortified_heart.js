import STATS from '../../stats/monsters/fortified_heart.js';
import { rewardCampClear } from '../rewards.js';

export default {
  attackProfile({ monster }) {
    return STATS.attackProfiles[monster.campAttackIndex % STATS.attackProfiles.length];
  },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
