import waterPistol from './water_pistol.js';
import waterBomb from './milo_bombe_a_eau.js';
import neverAlone from './milo_plus_jamais_seul.js';
import oneForAll from './milo_un_pour_tous.js';
import dad from './milo_papa.js';

export const ABILITY_BEHAVIORS = {
  [waterPistol.abilityId]: waterPistol,
  [waterBomb.abilityId]: waterBomb,
  [neverAlone.abilityId]: neverAlone,
  [oneForAll.abilityId]: oneForAll,
  [dad.abilityId]: dad,
};
export default ABILITY_BEHAVIORS;
