import eternalWaiting from './eternal_waiting.js';
import thousandNotifications from './thousand_notifications.js';
import fortifiedHeart from './fortified_heart.js';
import insatiable from './insatiable.js';
import fourIdealizations from './four_idealizations.js';
import unspoken from './unspoken.js';
import fadingPassion from './fading_passion.js';
import inseparable from './inseparable.js';
import ledgerOfLove from './ledger_of_love.js';

export const JUNGLE_MONSTER_TYPES = [
  eternalWaiting, thousandNotifications, fortifiedHeart, insatiable, fourIdealizations,
  unspoken, fadingPassion, inseparable, ledgerOfLove,
];
export const JUNGLE_MONSTERS_BY_ID = Object.fromEntries(JUNGLE_MONSTER_TYPES.map((monster) => [monster.id, monster]));

// Every camp group uses a provisional HP baseline from level-9, 2-cost Clash Royale troops.
// Unit HP is stored directly per member after dividing by five and adding 25%.
export const JUNGLE_BALANCE_REFERENCE = Object.freeze({
  clashLevel: 9,
  inkCost: 2,
  referenceGroupHp: 372,
  gameHpPerClashHp: 0.2,
  healthBonus: 0.25,
});
