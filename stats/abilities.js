import rookieStats from './heroes/rookie/index.js';
import raykaStats from './heroes/rayka/index.js';
import rebyStats from './heroes/reby/index.js';
import hugoStats from './heroes/hugo/index.js';
import ninjaStats from './heroes/ninja/index.js';
import kaguyaStats from './heroes/kaguya/index.js';
import burrowerStats from './heroes/burrower/index.js';
import medhiStats from './heroes/medhi/index.js';
import rangerStats from './heroes/ranger/index.js';
import wardenStats from './heroes/warden/index.js';
import claireStats from './heroes/claire/index.js';
import medicStats from './heroes/medic/index.js';
import macronStats from './heroes/macron/index.js';
import aliceStats from './heroes/alice/index.js';
import amelieStats from './heroes/amelie/index.js';
import davidLisnardStats from './heroes/david_lisnard/index.js';
import eliStats from './heroes/eli/index.js';
import susanStats from './heroes/susan/index.js';
import trumpStats from './heroes/trump/index.js';
import minoaStats from './heroes/minoa/index.js';
import redeemedDragonStats from './dragons/trump_redeemed_dragon.js';

export const ABILITIES = [...rookieStats.ABILITIES, ...raykaStats.ABILITIES, ...rebyStats.ABILITIES, ...hugoStats.ABILITIES, ...ninjaStats.ABILITIES, ...kaguyaStats.ABILITIES, ...burrowerStats.ABILITIES, ...medhiStats.ABILITIES, ...rangerStats.ABILITIES, ...wardenStats.ABILITIES, ...claireStats.ABILITIES, ...medicStats.ABILITIES, ...macronStats.ABILITIES, ...aliceStats.ABILITIES, ...amelieStats.ABILITIES, ...davidLisnardStats.ABILITIES, ...eliStats.ABILITIES, ...susanStats.ABILITIES, ...trumpStats.ABILITIES, ...minoaStats.ABILITIES, ...redeemedDragonStats.TRUMP_DRAGON_ABILITIES]
  .map((ability) => ({ ...ability, targeting: ability.targeting || (ability.heal ? 'self' : 'area') }));
