import brew from './zarov_breuvage_imperial.js';
import brewReactivation from './zarov_breuvage_reactivation.js';
import roller from './zarov_rouleau_compresseur.js';
import annexation from './zarov_annexion_inarretable.js';

export const ABILITY_BEHAVIORS = {
  [brew.abilityId]: brew,
  [brewReactivation.abilityId]: brewReactivation,
  [roller.abilityId]: roller,
  [annexation.abilityId]: annexation,
};
export default ABILITY_BEHAVIORS;
