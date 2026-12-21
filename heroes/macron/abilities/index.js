import crosswalk from './macron_crosswalk.js';
import job from './macron_job.js';
import riskyPolicy from './macron_quoi_quil_en_coute.js';
import article493 from './macron_49_3.js';
import republicanArena from './macron_barrage_republicain.js';

export const ABILITY_BEHAVIORS = {
  [crosswalk.abilityId]: crosswalk,
  [job.abilityId]: job,
  [riskyPolicy.abilityId]: riskyPolicy,
  [article493.abilityId]: article493,
  [republicanArena.abilityId]: republicanArena,
};
export default ABILITY_BEHAVIORS;
