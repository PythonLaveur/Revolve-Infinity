import adjustAbility from '../../../stats/heroes/claire/abilities/claire_tornado_adjust.js';
import { setTornadoRadius } from './tornado_state.js';

export const abilityId = adjustAbility.id;

export function validateAbility(game, claire, data, _target, _card, x, y) {
  if (!claire.orbitingField) return { valid: false, message: 'Danse tornade n’est pas active.' };
  const turnsUntilReady = (claire.orbitingField.radiusAdjustReadyTurn || 0) - game.turns.turnNumber;
  if (turnsUntilReady > 0)
    return { valid: false, message: `Changement de rayon indisponible pendant encore ${turnsUntilReady} tour${turnsUntilReady === 1 ? '' : 's'}.` };
  const requestedRadius = Math.hypot(x - claire.x, y - claire.y);
  return requestedRadius > 0.5 && requestedRadius <= data.maxOrbitRadius
    ? { valid: true }
    : { valid: false, message: `Choisis un rayon supérieur à 0,5 et maximal de ${data.maxOrbitRadius} unités.` };
}

export function castAbility(game, claire, data, context) {
  const requestedRadius = Math.hypot(context.x - claire.x, context.y - claire.y);
  if (!setTornadoRadius(claire, requestedRadius, data))
    return { handled: true, keepCard: true };
  claire.orbitingField.radiusAdjustReadyTurn = game.turns.turnNumber + data.cooldownTurns;
  game.addEvent(`${claire.stats.name} modifie le rayon de Danse tornade.`, claire.team);
  return { handled: true, keepCard: true };
}

export default { abilityId, validateAbility, castAbility };
