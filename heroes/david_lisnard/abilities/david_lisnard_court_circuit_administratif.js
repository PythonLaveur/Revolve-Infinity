import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { effectWeightOf } from '../../../combat/units/effect_weight.js';
import { empoweredEnergy } from './helpers.js';
import { grantEnergy } from '../energy.js';

export const abilityId = 'david_lisnard_court_circuit_administratif';

function boardTargets(game, david) {
  const dragon = game.neutralDragonTargetFor(david.team);
  return [
    ...game.board.troops.filter((unit) => unit.team !== david.team && unit.hp > 0 && !unit.burrowed && !unit.isUntargetable),
    ...game.board.turrets.filter((unit) => unit.team !== david.team && unit.hp > 0),
    ...game.board.towers.filter((unit) => unit.team !== david.team && unit.hp > 0),
    ...(dragon ? [dragon] : []),
  ];
}

function dashTargets(game, david, start, end, width) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 0) return [];
  return boardTargets(game, david).filter((target) => {
    const projection = Math.max(0, Math.min(1, ((target.x - start.x) * dx + (target.y - start.y) * dy) / lengthSquared));
    const nearestX = start.x + projection * dx;
    const nearestY = start.y + projection * dy;
    return Math.hypot(target.x - nearestX, target.y - nearestY) <= width + collisionRadiusOf(target);
  });
}

export function castAbility(game, david, data, context) {
  const recast = david.davidRecast?.abilityId === data.id ? david.davidRecast : null;
  let spent = recast?.energySpent || 0;
  if (recast) david.davidRecast = null;
  else {
    spent = empoweredEnergy(david, data, game);
    if (spent >= data.empoweredEnergyThreshold) {
      const recastCard = game.players[david.team].abilityHand.addTemporary({
        ...context.card,
        temporaryLabel: 'RECAST',
        temporaryId: `david-recast-${david.id}-${game.turns.turnNumber}`,
        expiresWithUnitId: david.id,
        expiresAtTurn: game.turns.turnNumber + 2,
      });
      david.davidRecast = {
        abilityId: data.id,
        energySpent: spent,
        startedAtTurn: game.turns.turnNumber,
        card: recastCard,
      };
    }
  }
  const range = data.dashDistance + (recast ? spent * data.recastRangePerEnergy : 0);
  const dx = context.x - david.x;
  const dy = context.y - david.y;
  const aimLength = Math.hypot(dx, dy) || 1;
  const distance = Math.min(range, aimLength);
  const start = { x: david.x, y: david.y };
  let end = { x: david.x + (dx / aimLength) * distance, y: david.y + (dy / aimLength) * distance };
  const destinationClear = (fraction) => game.isPathSegmentClear(
    start,
    { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction },
    david,
    game.board.troops,
  );
  if (!destinationClear(1)) {
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 16; iteration++) {
      const middle = (low + high) / 2;
      if (destinationClear(middle)) low = middle;
      else high = middle;
    }
    end = { x: start.x + (end.x - start.x) * low, y: start.y + (end.y - start.y) * low };
  }
  const scaledData = recast
    ? {
        ...data,
        scaling: Object.fromEntries(Object.entries(data.scaling || {}).map(([key, value]) => [
          key,
          value * (1 + spent * data.recastDamageMultiplierPerEnergy),
        ])),
      }
    : data;
  const hits = dashTargets(game, david, start, end, data.collisionRadius);
  if (hits.length) game.showDamageArea({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, radius: data.collisionRadius, team: david.team });
  for (const target of hits) game.damageWithAbility(scaledData, david, target);
  if (Math.hypot(end.x - start.x, end.y - start.y) > 1) {
    david.facing = Math.atan2(end.y - start.y, end.x - start.x);
    david.waypoints = [end];
    david.ignoreUnitCollisions = true;
    david.resolveUnitCollisionsOnStop = true;
  }
  return { handled: true };
}

export function onAbilityHit(game, david, data, target) {
  if (data.energyPerTarget > 0)
    grantEnergy(game, david, data.energyPerTarget * (data.perTargetEffectWeight ? effectWeightOf(target) : 1), target);
}

export function onTurnEnd(game, david) {
  const recast = david.davidRecast;
  if (recast && game.activePlayer().team === david.team && game.turns.turnNumber > recast.startedAtTurn)
    david.davidRecast = null;
}

export default { abilityId, castAbility, onAbilityHit, onTurnEnd };
