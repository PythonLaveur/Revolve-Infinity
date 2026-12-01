import monument from './monument_of_patience.js';
import letters from './unsent_letters.js';
import carapace from './carapace_07.js';
import borrower from './the_borrower.js';
import exceptions from './four_exceptions.js';
import redacted from './the_redacted.js';
import fading from './fading_argument.js';
import distance from './distance_entity.js';
import inventory from './inventory_of_nothing.js';

export const JUNGLE_MONSTER_TYPES = [
  monument, letters, carapace, borrower, exceptions, redacted, fading, distance, inventory,
];
export const JUNGLE_MONSTERS_BY_ID = Object.fromEntries(JUNGLE_MONSTER_TYPES.map((monster) => [monster.id, monster]));

// Every camp group uses the provisional level-9, two-elixir reference HP.
// Unit HP is stored directly per member after dividing by five and adding 25%.
export const JUNGLE_BALANCE_REFERENCE = Object.freeze({
  clashLevel: 9,
  elixirCost: 2,
  referenceGroupHp: 372,
  gameHpPerClashHp: 0.2,
  healthBonus: 0.25,
});
