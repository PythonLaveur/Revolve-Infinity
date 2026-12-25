import { HERO_STATS } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import selfie from './abilities/amelie_selfie_solidaire.js';
import taille from './abilities/amelie_taille.js';
import camera from './abilities/amelie_vous_etes_filmes.js';
export { HERO_STATS, PASSIVE_STATS };
export const ABILITIES = [selfie, taille, camera];
export default { HERO_STATS, PASSIVE_STATS, ABILITIES };
