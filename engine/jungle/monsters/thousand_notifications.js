import STATS from '../../../data/jungle/monsters/thousand_notifications.js';
import { applyJungleKillerBuff, rewardMonsterKill } from '../rewards.js';

export default {
  afterAttack({ camp, monster }) {
    camp.correspondenceAttacks += 1;
    const every = STATS.correspondence.attacksPerLetter;
    if (camp.correspondenceAttacks >= every) {
      camp.correspondenceAttacks -= every;
      camp.spawnBonusLetter(monster);
    }
  },
  onKill({ camp, monster, killer, killerPlayer }) {
    if (!monster.isOriginalCampMember || monster.noJungleReward) return true;
    rewardMonsterKill(camp, killer, killerPlayer, STATS, { grantBuff: false });
    if (killerPlayer) {
      const id = `jungle-${STATS.id}-tenacity-${camp.id}-${killer.id}`;
      const existing = killer.effects.find((effect) => effect.id === id);
      if (existing) existing.amount += STATS.killerBuff.amount;
      else applyJungleKillerBuff(killer, STATS.killerBuff, id);
    }
    return true;
  },
};
