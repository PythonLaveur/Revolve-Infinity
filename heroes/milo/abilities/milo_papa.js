import data from '../../../stats/heroes/milo/abilities/milo_papa.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
import { GAME_PARAMS } from '../../../stats/constants/index.js';

export const abilityId = data.id;

function rayDistanceToArenaEdge(point, direction, board) {
  const distances = [];
  if (direction.x > 0) distances.push((board.width - point.x) / direction.x);
  else if (direction.x < 0) distances.push(-point.x / direction.x);
  if (direction.y > 0) distances.push((board.height - point.y) / direction.y);
  else if (direction.y < 0) distances.push(-point.y / direction.y);
  return Math.max(0, Math.min(...distances.filter((distance) => Number.isFinite(distance) && distance >= 0)));
}

function laneGeometry(origin, angle, board) {
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const availableBehind = rayDistanceToArenaEdge(origin, { x: -direction.x, y: -direction.y }, board);
  const spawnOffset = Math.min(data.planeSpawnOffset, availableBehind);
  const start = { x: origin.x - direction.x * spawnOffset, y: origin.y - direction.y * spawnOffset };
  const length = rayDistanceToArenaEdge(start, direction, board);
  const end = { x: start.x + direction.x * length, y: start.y + direction.y * length };
  const center = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  return { direction, start, end, center, angle, length };
}

function addPuddleLane(game, milo, geometry) {
  game.board.visualZones.push({
    team: milo.team,
    x: geometry.center.x,
    y: geometry.center.y,
    angle: geometry.angle,
    length: geometry.length,
    width: data.width,
    puddle: true,
    remainingTurns: data.puddleDurationTurns,
    visual: { type: 'oriented-rectangle', fill: 'rgba(58, 181, 238, .2)', stroke: '#69e4ff', opacity: 0.62, lineWidth: 3 },
  });
}

function addWaterBlock(game, milo, x, y, kind = 'milo-water-block') {
  game.board.areaEffects.push({
    kind, abilityId, caster: milo, team: milo.team, x, y,
    framesKey: 'miloWaterBlock',
    width: data.waterBlockVisualWidth,
    height: data.waterBlockVisualHeight,
    fallHeight: data.waterBlockFallHeight,
    duration: data.waterBlockDurationSeconds,
    remainingSeconds: data.waterBlockDurationSeconds,
  });
}

export function castAbility(game, milo, ability, context) {
  if (ability.id !== abilityId) return;
  const dx = context.x - milo.x;
  const dy = context.y - milo.y;
  if (Math.hypot(dx, dy) < 1) {
    game.message = 'Choose a direction for the hydroplane';
    return { handled: true, keepCard: true };
  }
  const angle = Math.atan2(dy, dx);
  game.board.strikes.push({
    abilityId,
    caster: milo,
    team: milo.team,
    x: milo.x,
    y: milo.y,
    angle,
    remainingTurns: data.delayTurns,
  });
  game.addEvent(`${milo.stats.name} called the hydroplane.`, milo.team);
  return { handled: true };
}

export function resolveDelayedStrike(game, milo, strike) {
  if (strike.abilityId !== abilityId) return false;
  const geometry = laneGeometry({ x: strike.x, y: strike.y }, strike.angle, game.board);
  const duration = geometry.length / GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond;
  game.board.areaEffects.push({
    kind: 'milo-hydroplane-flight',
    abilityId,
    caster: milo,
    team: milo.team,
    start: geometry.start,
    end: geometry.end,
    angle: geometry.angle,
    width: data.width,
    length: geometry.length,
    duration,
    remainingSeconds: duration,
    visualKey: 'miloHydroplane',
    processedDistance: 0,
    nextWaterBlockDistance: data.waterBlockSpacing / 2,
    resolvedTargetIds: [],
  });
  return true;
}

function resolvePassage(game, milo, target, across) {
  const centerMultiplier = across <= data.centerBandWidth / 2 ? data.centerDamageAndHealingMultiplier : 1;
  if (target.team === milo.team) {
    game.applyHealing(target, milo.effectiveScalingStats.apt * data.scaling.apt * centerMultiplier, milo);
  } else if (movementTypeOf(target) === 'ground') {
    game.damageWithAbility({
      ...data, id: abilityId, damageType: 'physical',
      scaling: { apt: data.scaling.apt * centerMultiplier },
    }, milo, target);
    if (target.hp > 0) target.addEffect({
      id: `${abilityId}-slow-${game.turns.turnNumber}-${target.id}`,
      type: 'move-speed', displayLabel: 'Hydroplane slow', multiplier: data.slowMultiplier,
      isNegative: true, remainingTurns: data.slowDurationTurns,
      sourceUnit: milo, sourceActionType: abilityId, iconUrl: EFFECT_ICON_URLS.miloDad,
    });
  }
  addWaterBlock(game, milo, target.x, target.y, 'milo-water-block-impact');
}

export function onAreaEffectFrame(game, milo, effect) {
  if (effect.kind !== 'milo-hydroplane-flight' || effect.abilityId !== abilityId) return;
  const geometry = {
    start: effect.start,
    end: effect.end,
    angle: effect.angle,
    length: effect.length,
    center: { x: (effect.start.x + effect.end.x) / 2, y: (effect.start.y + effect.end.y) / 2 },
    direction: { x: Math.cos(effect.angle), y: Math.sin(effect.angle) },
  };
  const traveled = Math.min(effect.length, Math.max(0, effect.length * (1 - effect.remainingSeconds / effect.duration)));
  while (effect.nextWaterBlockDistance <= traveled) {
    const distance = effect.nextWaterBlockDistance;
    addWaterBlock(game, milo,
      geometry.start.x + geometry.direction.x * distance,
      geometry.start.y + geometry.direction.y * distance);
    effect.nextWaterBlockDistance += data.waterBlockSpacing;
  }
  const previous = effect.processedDistance || 0;
  const resolved = new Set(effect.resolvedTargetIds || []);
  for (const target of game.board.troops) {
    if (target.hp <= 0 || target.burrowed || target.isUntargetable || resolved.has(target.id)) continue;
    const dx = target.x - geometry.start.x;
    const dy = target.y - geometry.start.y;
    const along = dx * geometry.direction.x + dy * geometry.direction.y;
    const across = Math.abs(dx * -geometry.direction.y + dy * geometry.direction.x);
    const radius = target.collisionRadius || 0;
    if (along < 0 || along > effect.length || across > data.width / 2 + radius ||
      along + radius < previous || along - radius > traveled) continue;
    resolved.add(target.id);
    resolvePassage(game, milo, target, across);
  }
  effect.resolvedTargetIds = [...resolved];
  effect.processedDistance = traveled;
}

export function onAreaEffectVisualComplete(game, milo, effect) {
  if (effect.kind !== 'milo-hydroplane-flight' || effect.abilityId !== abilityId) return false;
  const geometry = {
    start: effect.start,
    end: effect.end,
    angle: effect.angle,
    length: effect.length,
    center: { x: (effect.start.x + effect.end.x) / 2, y: (effect.start.y + effect.end.y) / 2 },
    direction: { x: Math.cos(effect.angle), y: Math.sin(effect.angle) },
  };
  addPuddleLane(game, milo, geometry);
  game.addEvent(`${milo.stats.name}'s hydroplane completed its run.`, milo.team);
  return true;
}

export default { abilityId, castAbility, resolveDelayedStrike, onAreaEffectFrame, onAreaEffectVisualComplete };
