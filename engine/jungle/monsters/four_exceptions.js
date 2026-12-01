import EXCEPTIONS_STATS from '../../../data/jungle/monsters/four_exceptions.js';
import { applyJungleKillerBuff, grantJungleReward } from '../rewards.js';

export default {
  onKill({ camp, monster, killer, killerPlayer }) {
    grantJungleReward(killerPlayer, EXCEPTIONS_STATS.rewards);
    applyJungleKillerBuff(killer, EXCEPTIONS_STATS.killerBuff, `exceptions-${camp.id}`, 1);
    return true;
  },
};
