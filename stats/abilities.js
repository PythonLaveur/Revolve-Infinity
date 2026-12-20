import rookieStats from './heroes/rookie/index.js';
import raykaStats from './heroes/rayka/index.js';
import rebyStats from './heroes/reby/index.js';
import hugoStats from './heroes/hugo/index.js';
import ninjaStats from './heroes/ninja/index.js';
import kaguyaStats from './heroes/kaguya/index.js';
import burrowerStats from './heroes/burrower/index.js';
import vanguardStats from './heroes/vanguard/index.js';
import rangerStats from './heroes/ranger/index.js';
import wardenStats from './heroes/warden/index.js';
import sparkStats from './heroes/spark/index.js';
import medicStats from './heroes/medic/index.js';
import duelistStats from './heroes/duelist/index.js';
import sentinelStats from './heroes/sentinel/index.js';
import scoutStats from './heroes/scout/index.js';
import davidLisnardStats from './heroes/david_lisnard/index.js';
import artificerStats from './heroes/artificer/index.js';

export const ABILITIES = [...rookieStats.ABILITIES, ...raykaStats.ABILITIES, ...rebyStats.ABILITIES, ...hugoStats.ABILITIES, ...ninjaStats.ABILITIES, ...kaguyaStats.ABILITIES, ...burrowerStats.ABILITIES, ...vanguardStats.ABILITIES, ...rangerStats.ABILITIES, ...wardenStats.ABILITIES, ...sparkStats.ABILITIES, ...medicStats.ABILITIES, ...duelistStats.ABILITIES, ...sentinelStats.ABILITIES, ...scoutStats.ABILITIES, ...davidLisnardStats.ABILITIES, ...artificerStats.ABILITIES].map((ability) => ({ ...ability, targeting: ability.targeting || (ability.heal ? 'self' : 'area') }));
