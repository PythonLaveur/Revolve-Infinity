import charge from './alice_charge.js';
import gauntlet from './alice_gauntlet.js';
import judgment from './alice_judgment.js';

export const ABILITY_BEHAVIORS = {
  [charge.abilityId]: charge,
  [gauntlet.abilityId]: gauntlet,
  [judgment.abilityId]: judgment,
};
export default ABILITY_BEHAVIORS;
