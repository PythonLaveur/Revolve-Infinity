import INVENTORY_STATS from '../../../data/jungle/monsters/inventory_of_nothing.js';
import { GAME_PARAMS } from '../../../data/game_parameters.js';
import { rewardCampClear } from '../rewards.js';

export default {
  onApSpent({ camp, team, amount }) {
    if (!camp.isSpawned || amount <= 0 || camp.apStored >= INVENTORY_STATS.apStorage.threshold || !camp.enemiesInCamp(team).length) return;
    camp.apStored = Math.min(INVENTORY_STATS.apStorage.threshold,
      camp.apStored + amount * INVENTORY_STATS.apStorage.fraction);
  },
  attackBonus({ camp, monster }) {
    if (camp.apStored < INVENTORY_STATS.apStorage.threshold) return 0;
    const bonus = camp.apStored * INVENTORY_STATS.apStorage.damagePerAp;
    camp.apStored = 0;
    return bonus;
  },
  onDeath({ camp, killer }) {
    if (killer?.team === 0 || killer?.team === 1) {
      const player = camp.game.players[killer.team];
      player.ap = Math.min(GAME_PARAMS.economy.maxAP, player.ap + camp.apStored);
      camp.apStored = 0;
    }
  },
  onKill({ camp, monster, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, INVENTORY_STATS);
  },
};
