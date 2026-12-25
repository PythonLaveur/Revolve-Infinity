import data from '../../../stats/heroes/zvenko/abilities/zvenko_envoi_armes.js';
import { HERO_STATS } from '../../../stats/heroes/zvenko/index.js';
import { applyDonorPenalty, ensureDonationCard, isPlayerHero, spawnDrone } from './drone_helpers.js';

export const abilityId = data.id;

function selectedDonor(game, team, target) {
  return game.board.troops.find((unit) => unit.id === target?.abilityChoice && isPlayerHero(game, team, unit));
}

export function getCastCosts(game, caster, ability, target, card) {
  if (ability.id !== abilityId) return null;
  const donor = selectedDonor(game, caster.team, target);
  return donor
    ? { acCost: HERO_STATS.droneMobilization.donationAcCost, acPayer: donor }
    : { acCost: Infinity, acPayer: caster };
}

export function validateAbility(game, caster, ability, target, card) {
  if (ability.id !== abilityId) return null;
  const owner = game.board.troops.find((unit) => unit.id === card.expiresWithUnitId && unit.stats?.id === 'zvenko' && unit.hp > 0);
  const donor = selectedDonor(game, caster.team, target);
  const mobilization = owner?.zvenkoMobilization;
  if (!mobilization || mobilization.launched || mobilization.donatedHeroIds.includes(donor?.id))
    return { valid: false, message: 'Aucun recrutement de drones actif, ou ce héros a déjà contribué.' };
  if (!donor || donor === owner) return { valid: false, message: 'Choisissez un héros allié vivant.' };
  if (donor.ac < HERO_STATS.droneMobilization.donationAcCost) return { valid: false, message: 'Ce héros n’a pas assez d’AC.' };
  return null;
}

export function castAbility(game, caster, ability, context = {}) {
  if (ability.id !== abilityId) return null;
  const owner = game.board.troops.find((unit) => unit.id === context.card?.expiresWithUnitId && unit.stats?.id === 'zvenko' && unit.hp > 0);
  const donor = selectedDonor(game, caster.team, context.target);
  const mobilization = owner?.zvenkoMobilization;
  if (!owner || !donor || !mobilization) return { handled: true };
  const donorAtk = donor.effectiveScalingStats.atk;
  const settings = HERO_STATS.droneMobilization;
  const drone = spawnDrone(game, owner, donor.x, donor.y,
    donorAtk * settings.boostedAtkDonorAtkRatio,
    donorAtk * settings.boostedHpDonorAtkRatio, 'supporting');
  if (drone) drone.zvenkoDonorId = donor.id;
  mobilization.donatedHeroIds.push(donor.id);
  applyDonorPenalty(donor, 0);
  const donationCard = ensureDonationCard(game, owner, mobilization);
  game.addEvent(`${donor.stats.name} donated an FPV drone to Zvenko.`, donor.team);
  return { handled: true, keepCard: Boolean(donationCard.choiceOptions.length) };
}

export function onEffectExpired(_game, _owner, target, effect) {
  if (effect.sourceActionType !== abilityId || target.zvenkoDonorPenaltyStage === undefined) return;
  const nextStage = target.zvenkoDonorPenaltyStage + 1;
  if (nextStage >= HERO_STATS.droneMobilization.donorPenaltyFractions.length)
    target.zvenkoDonorPenaltyStage = undefined;
  else applyDonorPenalty(target, nextStage);
}

export default { abilityId, getCastCosts, validateAbility, castAbility, onEffectExpired };
