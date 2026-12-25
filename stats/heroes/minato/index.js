import { HERO_STATS as HERO_STATS_BASE } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import durACuire from './abilities/minato_dur_a_cuire.js';
import promesseDesFlots from './abilities/minato_promesse_des_flots.js';
import rideMyWave from './abilities/minato_ride_my_wave.js';
export { PASSIVE_STATS };
export const HERO_STATS = { ...HERO_STATS_BASE, passive: PASSIVE_STATS };
export const ABILITIES = [durACuire, promesseDesFlots, rideMyWave];
export default { HERO_STATS, ABILITIES };
