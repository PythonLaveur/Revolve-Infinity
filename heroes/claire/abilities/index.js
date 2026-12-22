import surpression from './claire_surpression.js';
import danseTornade from './claire_danse_tornade.js';
import eclatsEnSerie from './claire_eclats_en_serie.js';
import tornadoDisable from './claire_tornado_disable.js';
import tornadoAdjust from './claire_tornado_adjust.js';

export const ABILITY_BEHAVIORS = {
  [surpression.abilityId]: surpression,
  [danseTornade.abilityId]: danseTornade,
  [eclatsEnSerie.abilityId]: eclatsEnSerie,
  [tornadoDisable.abilityId]: tornadoDisable,
  [tornadoAdjust.abilityId]: tornadoAdjust,
};

export default ABILITY_BEHAVIORS;
