import CARAPACE_STATS from '../../../data/jungle/monsters/carapace_07.js';
import { rewardCampClear } from '../rewards.js';

export default {
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, CARAPACE_STATS);
  },
};
