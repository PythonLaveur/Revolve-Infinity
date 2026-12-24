import durACuire from './minato_dur_a_cuire.js';
import promesse from './minato_promesse_des_flots.js';
import rideMyWave from './minato_ride_my_wave.js';
export const ABILITY_BEHAVIORS = {
  [durACuire.abilityId]: durACuire,
  [promesse.abilityId]: promesse,
  [rideMyWave.abilityId]: rideMyWave,
};
export default ABILITY_BEHAVIORS;
