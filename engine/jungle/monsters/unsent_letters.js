import UNSENT_LETTERS_STATS from '../../../data/jungle/monsters/unsent_letters.js';
import { grantJungleReward } from '../rewards.js';

export default {
  afterAttack({ camp, monster }) {
    camp.correspondenceAttacks += 1;
    const every = UNSENT_LETTERS_STATS.correspondence.attacksPerLetter;
    if (camp.correspondenceAttacks >= every) {
      camp.correspondenceAttacks -= every;
      camp.spawnBonusLetter(monster);
    }
  },
  onKill({ monster, killerPlayer }) {
    if (!monster.noJungleReward) grantJungleReward(killerPlayer, UNSENT_LETTERS_STATS.rewards);
    return true;
  },
};
