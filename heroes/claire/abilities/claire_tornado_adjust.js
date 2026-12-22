import adjustAbility from '../../../stats/heroes/claire/abilities/claire_tornado_adjust.js';
import { setTornadoRadius } from './tornado_state.js';

export const abilityId = adjustAbility.id;

export function validateAbility(_game, claire, data, _target, _card, x, y) {
  if (!claire.orbitingField) return { valid: false, message: 'Danse tornade n’est pas active.' };
  const requestedRadius = Math.hypot(x - claire.x, y - claire.y);
  return requestedRadius > 0.5 && requestedRadius <= data.maxOrbitRadius
    ? { valid: true }
    : { valid: false, message: `Choisis un rayon supérieur à 0,5 et maximal de ${data.maxOrbitRadius} unités.` };
}

export function castAbility(game, claire, data, context) {
  const requestedRadius = Math.hypot(context.x - claire.x, context.y - claire.y);
  if (!setTornadoRadius(claire, requestedRadius, data))
    return { handled: true, keepCard: true };
  game.addEvent(`${claire.stats.name} change gratuitement le rayon de Danse tornade.`, claire.team);
  return { handled: true, keepCard: true };
}

export default { abilityId, validateAbility, castAbility };
