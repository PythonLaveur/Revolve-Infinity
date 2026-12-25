import { HERO_STATS as HERO_STATS_BASE, COMPANION_STATS } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import waterBomb from './abilities/milo_bombe_a_eau.js';
import neverAlone from './abilities/milo_plus_jamais_seul.js';
import oneForAll from './abilities/milo_un_pour_tous.js';
import dad from './abilities/milo_papa.js';
import waterPistol from './abilities/milo_water_pistol.js';

export { PASSIVE_STATS, COMPANION_STATS };
export const HERO_STATS = { ...HERO_STATS_BASE };
export const ABILITIES = [waterBomb, neverAlone, oneForAll, dad, waterPistol];
export default { HERO_STATS, COMPANION_STATS, ABILITIES };
