import guard from './ranger_guard.js';
import surge from './ranger_surge.js';
import strike from './ranger_strike.js';
export const ABILITY_BEHAVIORS = {
  [guard.abilityId]: guard,
  [surge.abilityId]: surge,
  [strike.abilityId]: strike,
};
export default ABILITY_BEHAVIORS;
