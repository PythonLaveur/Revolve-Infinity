import { HERO_STATS, EAGLE_STATS } from './stats.js';
import tariffLine from './abilities/trump_tariff_line.js';
import buildTheWall from './abilities/trump_build_the_wall.js';
import everyoneHasAPrice from './abilities/trump_everyone_has_a_price.js';
import hostileTakeover from './abilities/trump_hostile_takeover.js';
import { PASSIVE_STATS } from './passive.js';

export const HERO_STATS_WITH_PASSIVE = { ...HERO_STATS, ...PASSIVE_STATS };
export const EAGLE_STATS_WITH_PASSIVE = { ...EAGLE_STATS, ...PASSIVE_STATS };
export { HERO_STATS_WITH_PASSIVE as HERO_STATS, EAGLE_STATS_WITH_PASSIVE as EAGLE_STATS, PASSIVE_STATS };
export const ABILITIES = [tariffLine, buildTheWall, everyoneHasAPrice, hostileTakeover];
export default { HERO_STATS: HERO_STATS_WITH_PASSIVE, ABILITIES };
