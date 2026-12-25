import { HERO_STATS as HERO_STATS_BASE } from './stats.js';
import brew from './abilities/zarov_breuvage_imperial.js';
import roller from './abilities/zarov_rouleau_compresseur.js';
import annexation from './abilities/zarov_annexion_inarretable.js';
import brewReactivation from './abilities/zarov_breuvage_reactivation.js';
import { PASSIVE_STATS } from './passive.js';

export const HERO_STATS = { ...HERO_STATS_BASE, roller: roller.roller, banner: annexation.banner, bears: annexation.bears };
export { PASSIVE_STATS };
export const ABILITIES = [brew, roller, annexation, brewReactivation];
export default { HERO_STATS, ABILITIES };
