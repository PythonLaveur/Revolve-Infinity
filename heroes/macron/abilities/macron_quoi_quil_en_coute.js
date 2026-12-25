import { AbilityCard } from '../../../resources/cards/ability_card.js';

export const abilityId = 'macron_quoi_quil_en_coute';
const RECAST_ID = 'macron_49_3';

export function castAbility(game, macron, data) {
  if (data.id !== abilityId) return;
  game.applyHealing(macron, macron.maxHp * data.healFraction, macron);
  game.gainEnergy(macron, data.energyGain, abilityId);
  macron.addEffect({ id: `${abilityId}-speed-${macron.id}`, type: 'move-speed', modifierKey: abilityId, multiplier: data.moveSpeedMultiplier, remainingTurns: data.duration, sourceUnit: macron, displayLabel: 'Quoi qu’il en coûte' });
  macron.addEffect({ id: `${abilityId}-lifesteal-${macron.id}`, type: 'macron-lifesteal', fraction: data.lifestealFraction, remainingTurns: data.duration, sourceUnit: macron, displayLabel: 'Lifesteal' });
  macron.addEffect({ id: `${abilityId}-cost-${macron.id}`, type: 'macron-policy-cost', fraction: data.dotFractionPerTurn, remainingTurns: data.duration, sourceUnit: macron, displayLabel: 'Quoi qu’il en coûte' });
  const card = new AbilityCard(game.abilities[RECAST_ID]);
  card.expiresWithUnitId = macron.id;
  card.expiresAtTurn = game.turns.turnNumber + data.recastDurationTurns;
  game.players[macron.team].abilityHand.addTemporary(card);
  return { handled: true };
}

export function onBasicAttack(game, macron, _target, damage) {
  const lifesteal = macron.effects.find((effect) => effect.type === 'macron-lifesteal' && effect.remainingTurns > 0);
  if (lifesteal && damage > 0) game.applyHealing(macron, damage * lifesteal.fraction, macron);
}

export function onTurnEnd(game, macron) {
  const cost = macron.effects.find((effect) => effect.type === 'macron-policy-cost' && effect.remainingTurns > 0);
  if (cost) game.applyDamage(macron, macron.maxHp * cost.fraction, macron, { damageType: 'true', skipFragile: true, skipDamageAmplifiers: true });
}

export default { abilityId, castAbility, onBasicAttack, onTurnEnd };
