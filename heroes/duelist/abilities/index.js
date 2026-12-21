import guard from './duelist_guard.js';
import surge from './duelist_surge.js';
import strike from './duelist_strike.js';
export const ABILITY_BEHAVIORS = {
  [guard.abilityId]: guard,
  [surge.abilityId]: surge,
  [strike.abilityId]: strike,
};
export default ABILITY_BEHAVIORS;
