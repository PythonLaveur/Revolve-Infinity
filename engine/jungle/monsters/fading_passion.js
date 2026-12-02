import STATS from '../../../data/jungle/monsters/fading_passion.js';
import { rewardCampClear } from '../rewards.js';

export default {
  modifyBasicAttackDamage({ monster, baseDamage }) {
    return baseDamage * Math.max(STATS.damageDecay.floor, STATS.damageDecay.multiplier ** monster.damageDecayCount);
  },
  attackSpeedMultiplier({ monster }) {
    const config = STATS.consecutiveTargetAttackBonus;
    const bonus = Math.min(config.max, monster.consecutiveTargetAttacks * config.perAttack);
    return 1 + bonus;
  },
  afterAttack({ monster, target }) {
    monster.damageDecayCount += 1;
    if (monster.consecutiveAttackTarget === target) monster.consecutiveTargetAttacks += 1;
    else {
      monster.consecutiveAttackTarget = target;
      monster.consecutiveTargetAttacks = 1;
    }
  },
  onFocusChanged({ monster, previous, target }) {
    if (previous && previous !== target) {
      monster.consecutiveAttackTarget = target;
      monster.consecutiveTargetAttacks = 0;
    }
  },
  onControl({ monster }) {
    monster.consecutiveAttackTarget = null;
    monster.consecutiveTargetAttacks = 0;
  },
  onCalm({ monster }) {
    monster.damageDecayCount = 0;
    monster.consecutiveAttackTarget = null;
    monster.consecutiveTargetAttacks = 0;
  },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
