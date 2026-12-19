import eternalWaiting from './eternal_waiting.js';
import thousandNotifications from './thousand_notifications.js';
import fortifiedHeart from './fortified_heart.js';
import insatiable from './insatiable.js';
import fourIdealizations from './four_idealizations.js';
import unspoken from './unspoken.js';
import fadingPassion from './fading_passion.js';
import inseparable from './inseparable.js';
import ledgerOfLove from './ledger_of_love.js';
import wanderingAmnesty from './wandering_amnesty.js';
import wanderingCatharsis from './wandering_catharsis.js';

export const JUNGLE_MONSTER_TYPES = [
  eternalWaiting, thousandNotifications, fortifiedHeart, insatiable, fourIdealizations,
  unspoken, fadingPassion, inseparable, ledgerOfLove,
];
export const JUNGLE_MONSTERS_BY_ID = Object.fromEntries(JUNGLE_MONSTER_TYPES.map((monster) => [monster.id, monster]));
export const JUNGLE_WANDERER_TYPES = [wanderingAmnesty, wanderingCatharsis];
export const JUNGLE_WANDERERS_BY_ID = Object.fromEntries(JUNGLE_WANDERER_TYPES.map((creature) => [creature.id, creature]));

// Every camp group uses a provisional HP baseline from level-9, 2-cost Clash Royale troops.
// Unit HP is stored directly per member after dividing by five and adding 25%.
export const JUNGLE_BALANCE_REFERENCE = Object.freeze({
  clashLevel: 9,
  inkCost: 2,
  referenceGroupHp: 372,
  gameHpPerClashHp: 0.2,
  healthBonus: 0.25,
});
