import { AbilityCard } from '../../../resources/cards/ability_card.js';

export const TORNADO_ACTION_IDS = ['claire_tornado_disable', 'claire_tornado_adjust'];

export function stopTornado(game, claire) {
  claire.orbitingField = null;
  claire.effects = claire.effects.filter((effect) => effect.id !== `claire-tornado-slow-${claire.id}`);
  game.players[claire.team]?.abilityHand.removeTemporaryByAbilityIds(TORNADO_ACTION_IDS);
}

export function offerTornadoActions(game, claire) {
  const hand = game.players[claire.team].abilityHand;
  hand.removeTemporaryByAbilityIds(TORNADO_ACTION_IDS);
  for (const id of TORNADO_ACTION_IDS) {
    const card = new AbilityCard(game.abilities[id]);
    card.expiresWithUnitId = claire.id;
    hand.addTemporary(card);
  }
}

export function setTornadoRadius(claire, requestedRadius, data) {
  const state = claire.orbitingField;
  if (!state || !Number.isFinite(requestedRadius) || requestedRadius <= 0.5) return false;
  const radiusChange = data.maxRadiusChange;
  state.radius = Math.max(
    Math.max(0, state.radius - radiusChange),
    Math.min(Math.min(data.maxOrbitRadius, state.radius + radiusChange), requestedRadius),
  );
  return true;
}
