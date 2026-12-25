import { HERO_STATS } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import arcEnCiel from './abilities/grande_fleur_arc_en_ciel_radieux.js';
import refraction from './abilities/grande_fleur_refraction.js';
import sprayColore from './abilities/grande_fleur_spray_colore.js';
import surchargePrismique from './abilities/grande_fleur_surcharge_prismique.js';

export { HERO_STATS, PASSIVE_STATS };
export const ABILITIES = [arcEnCiel, refraction, sprayColore, surchargePrismique];
export default { HERO_STATS, PASSIVE_STATS, ABILITIES };
