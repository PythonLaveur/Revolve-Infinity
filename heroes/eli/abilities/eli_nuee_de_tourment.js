import { HERO_STATS } from '../../../stats/heroes/eli/index.js';
import { collisionRadiusOf, edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = 'eli_nuee_de_tourment';

function enemiesAround(game, eli, carrier, radius) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => target.team !== eli.team && target.hp > 0 && !target.burrowed &&
      !target.isUntargetable && Math.hypot(target.x - carrier.x, target.y - carrier.y) <= radius + collisionRadiusOf(target));
}

function transferSwarm(target, effect, destination) {
  if (!destination || destination.hp <= 0 || !effect || effect.spreadTargets?.[destination.id]) return false;
  effect.spreadTargets ||= {};
  effect.spreadTargets[destination.id] = true;
  destination.addEffect({
    ...effect,
    id: `${effect.swarmInstanceId}-spread-${destination.id}`,
    remainingTurns: effect.remainingTurns,
    sourceUnit: effect.sourceUnit,
  });
  return true;
}

export function castAbility(game, eli, data, context) {
  const effect = {
    id: `${context.actionId}-swarm-${context.target.id}`,
    type: 'eli-swarm',
    displayLabel: 'Nuée de tourment',
    icon: '✥',
    remainingTurns: data.duration,
    sourceUnit: eli,
    sourceActionId: context.actionId,
    sourceActionType: abilityId,
    swarmInstanceId: context.actionId,
    areaHits: {},
    spreadTargets: {},
    visual: { ...data.visual, radius: data.radius },
  };
  context.target.addEffect(effect);
  return { handled: true };
}

export function onTurnEnd(game, eli) {
  if (eli.stats.id !== HERO_STATS.id || eli.hp <= 0) return;
  const carriers = game.board.troops.filter((unit) => unit.hp > 0 && unit.effects.some((effect) =>
    effect.type === 'eli-swarm' && effect.sourceUnit === eli));
  for (const carrier of carriers) {
    const swarms = carrier.effects.filter((effect) => effect.type === 'eli-swarm' && effect.sourceUnit === eli);
    for (const swarm of swarms) {
      const turn = game.turns.turnNumber;
      for (const target of enemiesAround(game, eli, carrier, game.abilities[abilityId].radius)) {
        const key = String(target.id);
        swarm.areaHits[key] = (swarm.areaHits[key] || 0) + 1;
        const isHero = Boolean(game.stats[target.stats?.id]);
        const wasHitByDoll = target.eliDollHitTurn === turn;
        const multiplier = !isHero || wasHitByDoll
          ? game.abilities[abilityId].nonHeroDamageMultiplier
          : 1;
        const damage = {
          ...game.abilities[abilityId],
          scaling: { apt: game.abilities[abilityId].scaling.apt * multiplier },
          actionInstanceId: swarm.sourceActionId,
        };
        game.damageWithAbility(damage, eli, target, { ranged: true });
        if (target !== carrier && swarm.areaHits[key] > game.abilities[abilityId].spreadAfterHits && !swarm.spreadTargets?.[key])
          transferSwarm(carrier, swarm, target);
      }
    }
  }
}

export function onHealthDamage(game, eli, target, source) {
  if (target.hp > 0 || !target.effects) return;
  const swarms = target.effects.filter((effect) => effect.type === 'eli-swarm' && effect.sourceUnit === eli);
  if (!swarms.length) return;
  const radius = game.abilities[abilityId].spreadSearchRadius;
  const destination = game.board.troops
    .filter((unit) => unit !== target && unit.hp > 0 && unit.team !== eli.team && !unit.burrowed &&
      Math.hypot(unit.x - target.x, unit.y - target.y) <= radius + unit.collisionRadius)
    .sort((a, b) => edgeDistanceBetween(target, a) - edgeDistanceBetween(target, b))[0];
  for (const swarm of swarms) {
    if (transferSwarm(target, swarm, destination))
      target.effects = target.effects.filter((effect) => effect !== swarm);
  }
}

export default { abilityId, castAbility, onTurnEnd, onHealthDamage };
