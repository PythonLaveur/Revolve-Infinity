import FADING_STATS from '../../../data/jungle/monsters/fading_argument.js';
import { rewardCampClear } from '../rewards.js';

export default {
  modifyBasicAttackDamage({ monster, baseDamage }) {
    const decay = FADING_STATS.damageDecay;
    return baseDamage * Math.max(decay.floor, decay.multiplier ** monster.damageDecayCount);
  },
  afterAttack({ monster }) { monster.damageDecayCount += 1; },
  onCalm({ monster }) { monster.damageDecayCount = 0; },
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, FADING_STATS);
  },
};
