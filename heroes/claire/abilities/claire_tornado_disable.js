import disableAbility from '../../../stats/heroes/claire/abilities/claire_tornado_disable.js';
import { stopTornado } from './tornado_state.js';

export const abilityId = disableAbility.id;

export function validateAbility(_game, claire) {
  return claire.orbitingField
    ? { valid: true }
    : { valid: false, message: 'Danse tornade n’est pas active.' };
}

export function castAbility(game, claire) {
  if (!claire.orbitingField) return { handled: true };
  stopTornado(game, claire);
  game.addEvent(`${claire.stats.name} désactive Danse tornade.`, claire.team);
  return { handled: true };
}

export default { abilityId, validateAbility, castAbility };
