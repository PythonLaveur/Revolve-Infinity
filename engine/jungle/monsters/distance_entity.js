import DISTANCE_STATS from '../../../data/jungle/monsters/distance_entity.js';
import { rewardCampClear } from '../rewards.js';

export default {
  damageReduction({ camp, monster }) {
    const partner = camp.aliveMonsters.find((unit) => unit !== monster);
    const link = DISTANCE_STATS.link;
    if (!partner || !link) return 0;
    const separation = Math.hypot(monster.x - partner.x, monster.y - partner.y);
    return link.maxDamageReduction * Math.max(0, 1 - separation / link.radius);
  },
  onDeath({ camp, monster }) {
    for (const partner of camp.aliveMonsters) {
      if (partner === monster) continue;
      partner.hp = 0;
      partner.jungleDeathHandled = true;
    }
  },
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, DISTANCE_STATS);
  },
};
