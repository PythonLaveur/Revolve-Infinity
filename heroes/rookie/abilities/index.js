import rookieOverdrive from './rookie_overdrive.js';
import momentumShield from './momentum_shield.js';
import rocket from './rocket.js';
export const ABILITY_BEHAVIORS = {
  [rookieOverdrive.abilityId]: rookieOverdrive,
  [momentumShield.abilityId]: momentumShield,
  [rocket.abilityId]: rocket,
};
export default ABILITY_BEHAVIORS;
