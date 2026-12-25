import data from '../../../stats/heroes/zvenko/abilities/zvenko_lancement_offensive.js';
import { HERO_STATS } from '../../../stats/heroes/zvenko/index.js';
import { launchDrones } from './drone_helpers.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = data.id;

export function validateAbility(game, zvenko, ability, target) {
  if (ability.id !== abilityId) return null;
  if (!zvenko.zvenkoMobilization || zvenko.zvenkoMobilization.spawned < HERO_STATS.droneMobilization.durationTurns)
    return { valid: false, message: 'Les huit drones ne sont pas encore prêts.' };
  if (!target?.stats || target.team === zvenko.team || target.hp <= 0 || target.stats.movementType === 'air' ||
      edgeDistanceBetween(zvenko, target) > HERO_STATS.droneMobilization.launchRange)
    return { valid: false, message: 'Choisissez une cible terrestre ennemie à 280 unités ou moins.' };
  return null;
}

export function castAbility(game, zvenko, ability, context = {}) {
  if (ability.id !== abilityId) return null;
  launchDrones(game, zvenko, context.target);
  return { handled: true };
}

export default { abilityId, validateAbility, castAbility };
