import arcEnCiel from './grande_fleur_arc_en_ciel_radieux.js';
import refraction from './grande_fleur_refraction.js';
import sprayColore from './grande_fleur_spray_colore.js';
import surchargePrismique from './grande_fleur_surcharge_prismique.js';

export const ABILITY_BEHAVIORS = {
  [arcEnCiel.abilityId]: arcEnCiel,
  [refraction.abilityId]: refraction,
  [sprayColore.abilityId]: sprayColore,
  [surchargePrismique.abilityId]: surchargePrismique,
};
export default ABILITY_BEHAVIORS;
