import { HERO_STATS } from './stats.js';
import { PASSIVE_STATS } from './passive.js';
import charge from './abilities/alice_charge.js';
import gauntlet from './abilities/alice_gauntlet.js';
import judgment from './abilities/alice_judgment.js';
export { HERO_STATS, PASSIVE_STATS };
export const ABILITIES = [charge, gauntlet, judgment];
export default { HERO_STATS, PASSIVE_STATS, ABILITIES };
