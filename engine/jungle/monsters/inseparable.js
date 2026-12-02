import STATS from '../../../data/jungle/monsters/inseparable.js';
import { rewardCampClear } from '../rewards.js';

export default {
  damageReduction({ camp, monster }) {
    const partner = camp.aliveMonsters.find((unit) => unit !== monster);
    if (!partner) return 0;
    const separation = Math.hypot(monster.x - partner.x, monster.y - partner.y);
    return STATS.link.maxDamageReduction * Math.max(0, 1 - separation / STATS.link.radius);
  },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
