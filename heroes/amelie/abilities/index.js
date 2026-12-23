import selfie from './amelie_selfie_solidaire.js';
import taille from './amelie_taille.js';
import camera from './amelie_vous_etes_filmes.js';
export const ABILITY_BEHAVIORS = {
  [selfie.abilityId]: selfie,
  [taille.abilityId]: taille,
  [camera.abilityId]: camera,
};
export default ABILITY_BEHAVIORS;
