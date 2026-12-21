import pounce from './burrower_pounce.js';
import hush from './burrower_hush.js';
import tunnel from './burrower_tunnel.js';
export const ABILITY_BEHAVIORS = {
  [pounce.abilityId]: pounce,
  [hush.abilityId]: hush,
  [tunnel.abilityId]: tunnel,
};
export default ABILITY_BEHAVIORS;
