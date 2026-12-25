import { HERO_STATS as HERO_STATS_BASE } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import crosswalk from './abilities/macron_crosswalk.js';
import job from './abilities/macron_job.js';
import riskyPolicy from './abilities/macron_quoi_quil_en_coute.js';
import article493 from './abilities/macron_49_3.js';
import republicanArena from './abilities/macron_barrage_republicain.js';

export { PASSIVE_STATS };
export const HERO_STATS = { ...HERO_STATS_BASE, passive: PASSIVE_STATS };
export const ABILITIES = [crosswalk, job, riskyPolicy, article493, republicanArena];
export default { HERO_STATS, ABILITIES };
