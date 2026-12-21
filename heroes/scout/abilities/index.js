import guard from './scout_guard.js';
import surge from './scout_surge.js';
import strike from './scout_strike.js';
export const ABILITY_BEHAVIORS = {
  [guard.abilityId]: guard,
  [surge.abilityId]: surge,
  [strike.abilityId]: strike,
};
export default ABILITY_BEHAVIORS;
