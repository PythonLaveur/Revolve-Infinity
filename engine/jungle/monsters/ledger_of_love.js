import STATS from '../../../data/jungle/monsters/ledger_of_love.js';
import { GAME_PARAMS } from '../../../data/game_parameters.js';
import { rewardCampClear } from '../rewards.js';

export default {
  onApSpent({ camp, amount }) {
    const settings = STATS.apStorage;
    if (!camp.isSpawned || amount <= 0 || camp.apStored >= settings.threshold) return;
    const nearbyHero = camp.game.board.troops.some((unit) =>
      (unit.team === 0 || unit.team === 1) && unit.hp > 0 && !unit.stats.isBuilding && !unit.stats.isMinion &&
      Math.hypot(unit.x - camp.x, unit.y - camp.y) <= settings.range,
    );
    if (!nearbyHero) return;
    camp.apStored = Math.min(settings.threshold, camp.apStored + amount * settings.fraction);
  },
  attackBonus({ camp }) {
    if (camp.apStored < STATS.apStorage.threshold) return 0;
    const bonus = camp.apStored * STATS.apStorage.damagePerAp;
    camp.apStored = 0;
    return bonus;
  },
  onDeath({ camp, killer }) {
    if (camp.apRefunded || (killer?.team !== 0 && killer?.team !== 1)) return;
    camp.apRefunded = true;
    const player = camp.game.players[killer.team];
    player.ap = Math.min(GAME_PARAMS.economy.maxAP, player.ap + camp.apStored);
    camp.apStored = 0;
  },
  onKill({ camp, killer, killerPlayer }) {
    return rewardCampClear(camp, killer, killerPlayer, STATS);
  },
};
