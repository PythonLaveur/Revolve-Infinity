import { HERO_STATS as HERO_STATS_BASE } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import solitude from './abilities/minoa_larme_de_solitude.js';
import rebelPassion from './abilities/minoa_passion_rebelle.js';
import toxicAttraction from './abilities/minoa_attraction_toxique.js';

export { PASSIVE_STATS };
export const HERO_STATS = { ...HERO_STATS_BASE, passive: PASSIVE_STATS };
export const ABILITIES = [solitude, rebelPassion, toxicAttraction];
export default { HERO_STATS, ABILITIES };
