import { PASSIVE_STATS } from '../../stats/heroes/david_lisnard/index.js';
import { HERO_STATS } from '../../stats/heroes/david_lisnard/index.js';
import { effectWeightOf } from '../../combat/units/effect_weight.js';

export function grantEnergy(game, david, baseAmount, source = null) {
  const transformation = david.effects.find((effect) => effect.type === 'david-transformation');
  const multiplier = transformation?.energyGainMultiplier || 1;
  const amount = game.gainEnergy(david, baseAmount * multiplier, source);
  if (transformation && transformation.preparationTurnsRemaining > 0)
    transformation.preparationEnergyGained = (transformation.preparationEnergyGained || 0) + amount;
  return amount;
}

export function grantSourceEnergy(game, david, source, sourceActionType, actionInstanceId, eventType, amount, target = david) {
  if (!source || source.team === david.team || amount <= 0) return 0;
  const turn = Number(game.turns?.turnNumber) || 0;
  const sourceKey = `${source.id || source.stats?.id || source.name || 'unknown'}:${sourceActionType || 'untyped'}`;
  david.davidSourceEvents ||= Object.create(null);
  let record = david.davidSourceEvents[sourceKey];
  if (!record || record.activeTurn !== turn) {
    const unfamiliar = !record || turn - record.lastSeenTurn >= PASSIVE_STATS.recentSourceWindowTurns;
    record = {
      ...(record || {}),
      activeTurn: turn,
      lastSeenTurn: turn,
      multiplier: unfamiliar ? PASSIVE_STATS.unfamiliarSourceMultiplier : 1,
      eventTurns: Object.create(null),
    };
    david.davidSourceEvents[sourceKey] = record;
  }
  const eventKey = `${actionInstanceId || sourceActionType || 'untyped'}:${eventType}:${target?.id || target?.stats?.id || 'self'}`;
  if (record.eventTurns[eventKey] === turn) return 0;
  record.eventTurns[eventKey] = turn;
  return grantEnergy(game, david, amount * record.multiplier * effectWeightOf(source), source);
}
