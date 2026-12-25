import data from '../../../stats/heroes/milo/abilities/milo_plus_jamais_seul.js';
import oneForAllData from '../../../stats/heroes/milo/abilities/milo_un_pour_tous.js';
import { COMPANION_STATS } from '../../../stats/heroes/milo/index.js';
import { Troop } from '../../../combat/units/troop.js';
import { AbilityCard } from '../../../resources/cards/ability_card.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;
const reactivationId = oneForAllData.id;

function openReactivation(game, milo, companion) {
  const card = game.players[milo.team].abilityHand.addTemporary(new AbilityCard(oneForAllData));
  card.ownerTeam = milo.team;
  card.troopId = milo.stats.id;
  card.allowAnyAlliedCaster = true;
  card.miloOwnerId = milo.id;
  card.expiresWithUnitId = milo.id;
  card.expiresAtTurn = game.turns.turnNumber + oneForAllData.durationAfterMiloDeathTurns;
  card.miloCompanionId = companion.id;
}

export function castAbility(game, milo, ability, context) {
  if (ability.id !== abilityId) return null;
  const ally = context.target;
  if (!ally || ally.team !== milo.team || ally.hp <= 0) return { handled: true };
  const position = game.findPlacementPosition(milo.team, ally.x, ally.y, COMPANION_STATS);
  if (!position) { game.message = 'There is no room to call Milo’s companion.'; return { handled: true, keepCard: true }; }
  const companion = new Troop(game.stats.milo_companion, milo.team, position.x, position.y);
  companion.summonedBy = milo;
  companion.stunned = false;
  companion.miloCompanionAbilityId = abilityId;
  companion.miloCompanionOwnerId = milo.id;
  companion.expiresAtTurn = game.turns.turnNumber + data.duration;
  companion.targetPreference = 'allies';
  game.board.addTroop(companion);
  game.players[milo.team].units.push(companion);
  openReactivation(game, milo, companion);
  return { handled: true };
}

export function onTurnEnd(game, unit) {
  if (unit.stats.id !== COMPANION_STATS.id || unit.hp <= 0) return;
  const allies = game.board.troops.filter((candidate) => candidate.team === unit.team && candidate.hp > 0 &&
    candidate.stats.countsAsHero !== false && game.stats[candidate.stats.id]);
  const owner = game.board.troops.find((candidate) => candidate.id === unit.miloCompanionOwnerId) || unit.summonedBy;
  if (!owner) return;
  for (const ally of allies) {
    if (edgeDistanceBetween(unit, ally) > data.auraRadius) continue;
    ally.addEffect({
      id: `${abilityId}-psych-resist`, type: 'psychological-resistance',
      displayLabel: 'Never Alone', psychologicalResistanceBonus: owner.effectiveScalingStats.apt * data.auraAptRatio,
      remainingTurns: data.auraRefreshDurationTurns, iconUrl: EFFECT_ICON_URLS.miloCompanionAura,
      sourceUnit: owner, sourceActionType: abilityId,
    });
  }
}

export function planTurnMovement(game, unit, deadline) {
  if (unit.stats.id !== COMPANION_STATS.id || unit.hp <= 0) return null;
  const allies = game.board.troops.filter((candidate) => candidate.team === unit.team && candidate !== unit &&
    candidate.hp > 0 && game.stats[candidate.stats.id] && candidate.stats.countsAsHero !== false);
  const nearest = allies.sort((a, b) => edgeDistanceBetween(unit, a) - edgeDistanceBetween(unit, b))[0];
  if (!nearest) return { handled: true, waypoints: [] };
  unit.focus = nearest;
  return { handled: true, waypoints: game.moveAutomatically(unit, nearest, true, allies, deadline) };
}

export function validateAbility(game, milo, ability, _target, card) {
  if (ability.id === reactivationId && card?.temporaryAction) {
    const companion = game.board.troops.find((unit) => unit.id === card.miloCompanionId);
    if (!milo || milo.hp <= 0 || !companion || companion.hp <= 0)
      return { valid: false, message: 'Milo’s companion is no longer available.' };
  }
  return null;
}

export default { abilityId, castAbility, onTurnEnd, planTurnMovement, validateAbility };
