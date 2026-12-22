import { HERO_STATS } from './stats.js';
import surpression from './abilities/claire_surpression.js';
import danseTornade from './abilities/claire_danse_tornade.js';
import eclatsEnSerie from './abilities/claire_eclats_en_serie.js';
import tornadoDisable from './abilities/claire_tornado_disable.js';
import tornadoAdjust from './abilities/claire_tornado_adjust.js';

export { HERO_STATS };
export const ABILITIES = [surpression, danseTornade, eclatsEnSerie, tornadoDisable, tornadoAdjust];
export default { HERO_STATS, ABILITIES };
