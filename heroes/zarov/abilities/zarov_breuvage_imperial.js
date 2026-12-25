import data from '../../../stats/heroes/zarov/abilities/zarov_breuvage_imperial.js';
import reactivationData from '../../../stats/heroes/zarov/abilities/zarov_breuvage_reactivation.js';
import { AbilityCard } from '../../../resources/cards/ability_card.js';
import { EffectSystem } from '../../../combat/effects/system.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';

export const abilityId = data.id;

export function validateAbility(_game, zarov, ability) {
  if (ability.id !== abilityId) return null;
  if (zarov.effects.some((effect) => effect.id === `${abilityId}-${zarov.id}`))
    return { valid: false, message: 'Breuvage impérial is already active; use its purple recast card.' };
  return null;
}

export function castAbility(game, zarov, ability) {
  if (ability.id !== abilityId) return null;
  zarov.zarovDrinkOwnerTurns = 0;
  zarov.addEffect({
    id: `${abilityId}-${zarov.id}`,
    type: 'move-speed', category: 'debuff',
    displayLabel: 'Breuvage impérial', iconUrl: ABILITY_ICON_URLS[abilityId],
    remainingTurns: data.durationTurns,
    multiplier: 1,
    sourceUnit: zarov,
    sourceActionType: abilityId,
  });
  const card = game.players[zarov.team].abilityHand.addTemporary(new AbilityCard(game.abilities[reactivationData.id]));
  card.expiresAtTurn = game.turns.turnNumber + data.durationTurns;
  card.expiresWithUnitId = zarov.id;
  return { handled: true };
}

export function onTurnEnd(game, zarov) {
  if (zarov.stats?.id !== 'zarov' || game.turns.currentTeam !== zarov.team || zarov.hp <= 0) return;
  const drink = zarov.effects.find((effect) => effect.id === `${abilityId}-${zarov.id}`);
  if (!drink) return;
  if (zarov.effects.some((effect) => ['stun', 'airborne', 'knock-up', 'knockup', 'fear', 'silence', 'charm'].includes(effect.type))) {
    EffectSystem.remove(zarov, (effect) => effect === drink);
    game.players[zarov.team].abilityHand.removeTemporary((card) => card.abilityId === reactivationData.id && card.expiresWithUnitId === zarov.id);
    game.addEvent(`${zarov.stats.name} is interrupted and stops drinking.`, zarov.team);
    return;
  }
  zarov.zarovDrinkOwnerTurns = (zarov.zarovDrinkOwnerTurns || 0) + 1;
  const multiplier = Math.max(data.minimumMovementMultiplier,
    1 - data.movementSlowPerOwnerTurn * zarov.zarovDrinkOwnerTurns);
  EffectSystem.remove(zarov, (effect) => effect === drink);
  zarov.addEffect({
    ...drink,
    id: `${abilityId}-${zarov.id}`,
    type: 'move-speed',
    category: 'debuff',
    displayLabel: 'Breuvage impérial',
    multiplier,
    remainingTurns: drink.remainingTurns,
    sourceUnit: zarov,
    sourceActionType: abilityId,
  });
  game.applyHealing(zarov, Math.max(0, zarov.maxHp - zarov.hp) * data.healMissingHealthFraction, zarov);
  game.gainEnergy(zarov, data.energyPerOwnerTurn, abilityId);
}

export default { abilityId, validateAbility, castAbility, onTurnEnd };
