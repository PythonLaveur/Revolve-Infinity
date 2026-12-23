import { HERO_STATS, EAGLE_STATS } from './stats.js';
import customsBorder from './abilities/trump_customs_border.js';
import buildTheWall from './abilities/trump_build_the_wall.js';
import everyoneHasAPrice from './abilities/trump_everyone_has_a_price.js';
import hostileTakeover from './abilities/trump_hostile_takeover.js';

export { HERO_STATS, EAGLE_STATS };
export const ABILITIES = [customsBorder, buildTheWall, everyoneHasAPrice, hostileTakeover];
export default { HERO_STATS, ABILITIES };
