import { scaleDamage } from '../../../combat/units/damage.js';
import { collisionRadiusOf, isImmobileBuilding } from '../../../combat/units/stats.js';
import { offerTornadoActions, stopTornado } from './tornado_state.js';

export const abilityId = 'claire_danse_tornade';

export function getCastCosts(_game, claire, data) {
  if (!claire.pendingTornadoAim) return { apCost: 0, acCost: 0 };
  return { apCost: data.apCost, acCost: data.acCost };
}

export function validateAbility(_game, claire, data, _target, _card, x, y) {
  if (claire.orbitingField) return { valid: false, message: 'Utilise les actions violettes de Danse tornade.' };
  if (claire.pendingTornadoAim) {
    const dx = x - claire.x;
    const dy = y - claire.y;
    const cross = claire.pendingTornadoAim.x * dy - claire.pendingTornadoAim.y * dx;
    return Math.abs(cross) > 1e-3
      ? { valid: true }
      : { valid: false, message: 'Clique d’un côté du rayon initial pour choisir le sens de rotation.' };
  }
  const distance = Math.hypot(x - claire.x, y - claire.y);
  return distance > 0.5 && distance <= data.maxOrbitRadius
    ? { valid: true }
    : { valid: false, message: `Choisis un rayon entre 1 et ${data.maxOrbitRadius} unités.` };
}

export function castAbility(game, claire, data, context) {
  if (!claire.pendingTornadoAim) {
    const dx = context.x - claire.x;
    const dy = context.y - claire.y;
    claire.pendingTornadoAim = { x: dx, y: dy, radius: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
    return {
      handled: true,
      keepCard: true,
      continueTargeting: true,
      message: 'Clique d’un côté du rayon initial pour définir le sens de rotation.',
    };
  }
  const initialAim = claire.pendingTornadoAim;
  const directionX = context.x - claire.x;
  const directionY = context.y - claire.y;
  const rotationDirection = initialAim.x * directionY - initialAim.y * directionX > 0 ? 1 : -1;
  claire.pendingTornadoAim = null;
  claire.orbitingField = {
    abilityId,
    radius: Math.min(initialAim.radius, data.maxOrbitRadius),
    angle: initialAim.angle,
    rotationDirection,
    radiusAdjustReadyTurn: game.turns.turnNumber,
    rotation: null,
    visual: {
      kind: 'orbit-pair',
      color: '#d8b85b',
      bandWidth: data.orbitBandWidth,
      spriteKey: 'claireTornado',
      spriteSize: data.orbitBandWidth * 1.65,
    },
    active: true,
  };
  claire.addEffect({
    id: `claire-tornado-slow-${claire.id}`,
    type: 'move-speed',
    category: 'debuff',
    displayLabel: 'Danse tornade',
    multiplier: data.selfMoveSpeedMultiplier,
    isNegative: true,
    sourceUnit: claire,
    sourceActionType: abilityId,
  });
  offerTornadoActions(game, claire);
  game.addEvent(`${claire.stats.name} active Danse tornade.`, claire.team);
  return { handled: true };
}

function opposingTargets(game, claire) {
  const targets = [...game.board.troops, ...game.board.turrets, ...game.board.towers];
  const dragon = game.neutralDragonTargetFor(claire.team);
  if (dragon) targets.push(dragon);
  return targets.filter((target) => target.hp > 0 && target.team !== claire.team && !target.burrowed && !target.isUntargetable);
}

function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 1e-8) return Math.hypot(point.x - start.x, point.y - start.y);
  const projection = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + dx * projection), point.y - (start.y + dy * projection));
}

export function onFrameUpdate(game, claire, _moveStep, dt) {
  const state = claire.orbitingField;
  const rotation = state?.rotation;
  if (!rotation || !Number.isFinite(dt) || dt <= 0 || claire.hp <= 0) return;
  const data = game.abilities[abilityId];
  const previousAngle = state.angle;
  const previousElapsedSeconds = rotation.elapsedSeconds;
  rotation.elapsedSeconds = Math.min(data.orbitAnimationDurationSeconds, previousElapsedSeconds + dt);
  const elapsedThisFrame = rotation.elapsedSeconds - previousElapsedSeconds;
  const acRegenMultiplier = Math.max(0, claire.acGenerationMultiplier || 1);
  state.angle += rotation.direction * data.orbitRotationDegreesPerTurn * Math.PI / 180 *
    elapsedThisFrame / data.orbitAnimationDurationSeconds * acRegenMultiplier;
  const damageData = { ...data, actionInstanceId: rotation.actionId };
  for (const target of opposingTargets(game, claire)) {
    if (rotation.hitTargets.has(target)) continue;
    const targetRadius = collisionRadiusOf(target) + data.orbitBandWidth / 2;
    let tangent = null;
    for (const offset of [0, Math.PI]) {
      const start = {
        x: claire.x + Math.cos(previousAngle + offset) * state.radius,
        y: claire.y + Math.sin(previousAngle + offset) * state.radius,
      };
      const end = {
        x: claire.x + Math.cos(state.angle + offset) * state.radius,
        y: claire.y + Math.sin(state.angle + offset) * state.radius,
      };
      if (distanceToSegment(target, start, end) > targetRadius) continue;
      tangent = { x: end.x - start.x, y: end.y - start.y };
      break;
    }
    if (!tangent) continue;
    rotation.hitTargets.add(target);
    game.damageWithAbility(damageData, claire, target, { ranged: true });
    if (target.hp <= 0 || isImmobileBuilding(target) || target.isNeutralDragonTarget) continue;
    const tangentLength = Math.hypot(tangent.x, tangent.y) || 1;
    const origin = { x: target.x - tangent.x / tangentLength, y: target.y - tangent.y / tangentLength };
    const distance = scaleDamage(claire.effectiveScalingStats, data.knockbackScaling || {});
    game.knockbackTarget(origin, target, distance);
  }
  if (rotation.elapsedSeconds >= data.orbitAnimationDurationSeconds) state.rotation = null;
}

export function onTurnEnd(game, claire) {
  const state = claire.orbitingField;
  if (!state) return;
  if (claire.hp <= 0) {
    stopTornado(game, claire);
    return;
  }
  if (game.turns.currentTeam !== claire.team) return;
  const data = game.abilities[abilityId];
  const player = game.players[claire.team];
  if (player.ap < data.upkeepApCost) {
    stopTornado(game, claire);
    game.addEvent(`Danse tornade s’arrête : Claire ne peut pas payer ${data.upkeepApCost} AP.`, claire.team);
    return;
  }
  player.ap -= data.upkeepApCost;
  if (!state.rotation)
    state.rotation = {
      startAngle: state.angle,
      direction: state.rotationDirection,
      elapsedSeconds: 0,
      hitTargets: new Set(),
      actionId: `${abilityId}:orbit:${game.turns.turnNumber}`,
    };
}

export function cancelAbilityTargeting(_game, claire) {
  claire.pendingTornadoAim = null;
}

export default { abilityId, getCastCosts, validateAbility, castAbility, cancelAbilityTargeting, onFrameUpdate, onTurnEnd };
