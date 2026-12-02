import STATS from '../../../data/jungle/monsters/four_idealizations.js';
import { applyJungleKillerBuff, rewardMonsterKill } from '../rewards.js';

export default {
  onKill({ camp, monster, killer, killerPlayer }) {
    if (!monster.isOriginalCampMember || monster.noJungleReward) return true;
    rewardMonsterKill(camp, killer, killerPlayer, STATS, { grantBuff: false });
    if (killerPlayer) applyJungleKillerBuff(killer, STATS.killerBuff, `jungle-authenticity-${killer.id}`, 1);
    return true;
  },
};
