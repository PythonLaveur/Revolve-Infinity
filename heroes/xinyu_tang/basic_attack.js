import { scaleDamage } from '../../combat/units/damage.js';
import { collisionRadiusOf } from '../../combat/units/stats.js';

const basicAttackActionType = 'basic-attack';

function bezierPoint(path, t) {
  const inverse = 1 - t;
  const { start, controlStart, controlEnd, end } = path;
  return {
    x: inverse ** 3 * start.x + 3 * inverse ** 2 * t * controlStart.x +
      3 * inverse * t ** 2 * controlEnd.x + t ** 3 * end.x,
    y: inverse ** 3 * start.y + 3 * inverse ** 2 * t * controlStart.y +
      3 * inverse * t ** 2 * controlEnd.y + t ** 3 * end.y,
  };
}

function appendStraightPath(points, start, end, segments) {
  for (let index = 1; index <= segments; index++) {
    const progress = index / segments;
    points.push({
      x: start.x + (end.x - start.x) * progress,
      y: start.y + (end.y - start.y) * progress,
    });
  }
}

function appendConvergingCurve(points, start, target, convergenceAxis, direction, profile) {
  const distance = Math.hypot(target.x - start.x, target.y - start.y);
  const controlStartDistance = distance * profile.projectileControlStartFraction;
  const controlEndDistance = distance * profile.projectileControlEndFraction;
  const approachDistance = distance * profile.projectileConvergenceApproachFraction;
  const approachPoint = {
    x: target.x + convergenceAxis.x * approachDistance,
    y: target.y + convergenceAxis.y * approachDistance,
  };
  const path = {
    start,
    controlStart: {
      x: start.x + direction.x * controlStartDistance,
      y: start.y + direction.y * controlStartDistance,
    },
    controlEnd: {
      x: approachPoint.x + convergenceAxis.x * controlEndDistance,
      y: approachPoint.y + convergenceAxis.y * controlEndDistance,
    },
    end: approachPoint,
  };
  for (let index = 1; index <= profile.projectileCurveSegments; index++)
    points.push(bezierPoint(path, index / profile.projectileCurveSegments));
  appendStraightPath(points, approachPoint, target, Math.max(2, Math.ceil(profile.projectileCurveSegments * profile.projectileConvergenceApproachFraction)));
}

function projectileContactDistance(start, end, target, orientationAngle, profile) {
  const movementX = end.x - start.x;
  const movementY = end.y - start.y;
  const movementLengthSquared = movementX * movementX + movementY * movementY;
  if (movementLengthSquared <= 1e-8) return null;
  const axis = { x: Math.cos(orientationAngle), y: Math.sin(orientationAngle) };
  const normal = { x: -axis.y, y: axis.x };
  const halfLength = profile.projectileHitboxLength / 2;
  const halfWidth = profile.projectileHitboxWidth / 2;
  const targetRadius = collisionRadiusOf(target);

  const overlaps = (progress) => {
    const centerX = start.x + movementX * progress;
    const centerY = start.y + movementY * progress;
    const relativeX = target.x - centerX;
    const relativeY = target.y - centerY;
    const along = Math.abs(relativeX * axis.x + relativeY * axis.y);
    const across = Math.abs(relativeX * normal.x + relativeY * normal.y);
    return Math.hypot(Math.max(0, along - halfLength), Math.max(0, across - halfWidth)) <= targetRadius;
  };

  if (overlaps(0)) return 0;
  const closestProgress = Math.max(0, Math.min(1,
    ((target.x - start.x) * movementX + (target.y - start.y) * movementY) / movementLengthSquared));
  if (!overlaps(closestProgress)) return null;
  let low = 0;
  let high = closestProgress;
  for (let iteration = 0; iteration < 18; iteration++) {
    const middle = (low + high) / 2;
    if (overlaps(middle)) high = middle;
    else low = middle;
  }
  return Math.sqrt(movementLengthSquared) * high;
}

function firstRayInterception(game, xinyu, primaryTarget, start, rayDirection, rayLength, profile, orientationAngle) {
  let first = null;
  const end = {
    x: start.x + rayDirection.x * rayLength,
    y: start.y + rayDirection.y * rayLength,
  };
  for (const candidate of hookTargets(game, xinyu)) {
    if (candidate === primaryTarget) continue;
    const contactDistance = projectileContactDistance(start, end, candidate, orientationAngle, profile);
    if (contactDistance !== null && (!first || contactDistance < first.distance)) {
      first = {
        distance: contactDistance,
        point: {
          x: start.x + rayDirection.x * contactDistance,
          y: start.y + rayDirection.y * contactDistance,
        },
      };
    }
  }
  return first && first.distance <= rayLength
    ? first
    : { distance: rayLength, point: end };
}

function createHookPath(game, xinyu, target, profile, side) {
  const baseAngle = Math.atan2(target.y - xinyu.y, target.x - xinyu.x);
  const inwardAngle = baseAngle + side * Math.PI / 2;
  const axis = { x: Math.cos(baseAngle), y: Math.sin(baseAngle) };
  const normal = { x: -axis.y, y: axis.x };
  const start = {
    x: xinyu.x + axis.x * xinyu.collisionRadius,
    y: xinyu.y + axis.y * xinyu.collisionRadius,
  };
  const end = { x: target.x, y: target.y };
  const spread = side * profile.projectileSpreadDegrees * Math.PI / 180;
  const rayDirection = {
    x: axis.x * Math.cos(spread) + normal.x * Math.sin(spread),
    y: axis.y * Math.cos(spread) + normal.y * Math.sin(spread),
  };
  const convergenceAngle = baseAngle + spread + side * profile.projectileConvergenceTurnDegrees * Math.PI / 180;
  const convergenceAxis = { x: Math.cos(convergenceAngle), y: Math.sin(convergenceAngle) };
  const targetProjection = (end.x - start.x) * axis.x + (end.y - start.y) * axis.y;
  const rayLength = Math.max(0, targetProjection / Math.cos(spread));
  const interception = firstRayInterception(game, xinyu, target, start, rayDirection, rayLength, profile, inwardAngle);
  const pathPoints = [start];
  appendStraightPath(pathPoints, start, interception.point, profile.projectileCurveSegments);
  const convergenceStartIndex = pathPoints.length - 1;
  const reachedFlank = interception.distance >= rayLength - 1e-6;
  if (reachedFlank) {
    // The side-by-side endpoint has the target's axial coordinate, so this
    // final straight segment is exactly perpendicular to the attack axis.
    appendStraightPath(pathPoints, interception.point, end, profile.projectileCurveSegments);
  } else {
    // An intervening enemy starts the inward curve early. The curve still
    // arrives at the focus with a perpendicular final tangent.
    appendConvergingCurve(pathPoints, interception.point, end, convergenceAxis, rayDirection, profile);
  }
  const pathDistances = [0];
  for (let index = 1; index < pathPoints.length; index++) {
    const previous = pathPoints[index - 1];
    const current = pathPoints[index];
    pathDistances.push(pathDistances[index - 1] + Math.hypot(current.x - previous.x, current.y - previous.y));
  }
  return {
    pathPoints,
    pathDistances,
    pathLength: pathDistances.at(-1) || 0,
    convergenceStartDistance: pathDistances[convergenceStartIndex] || 0,
    orientationAngle: inwardAngle,
  };
}

function hookCrossesTarget(pathPoints, target, profile, orientationAngle) {
  for (let index = 1; index < pathPoints.length; index++) {
    if (projectileContactDistance(pathPoints[index - 1], pathPoints[index], target, orientationAngle, profile) !== null)
      return true;
  }
  return false;
}

function hookTargets(game, xinyu) {
  const targets = [...game.targetsFor(xinyu)];
  const dragon = game.neutralDragonTargetFor(xinyu.team);
  if (dragon && !targets.includes(dragon)) targets.push(dragon);
  return [...new Set(targets)].filter((target) => target && target.team !== xinyu.team && target.hp > 0 &&
    !target.burrowed && !target.isUntargetable && xinyu.canTarget(target));
}

function resolveHookImpact(game, xinyu, target, profile, pathPoints, orientationAngle, critical, criticalMultiplier, hookIndex) {
  const actionId = `${xinyu.currentCombatActionId || 'basic-attack'}:crochet-${hookIndex}`;
  const hitTargets = hookTargets(game, xinyu).filter((candidate) =>
    hookCrossesTarget(pathPoints, candidate, profile, orientationAngle));
  let totalDamage = 0;
  for (const victim of hitTargets) {
    const targetHpBonus = Math.round((victim.maxHp || 0) * (profile.targetMaxHpFraction || 0));
    const rawDamage = Math.round(
      (scaleDamage(xinyu.effectiveScalingStats, profile.scaling || {}) + targetHpBonus) *
        (xinyu.skillStatMultiplier?.('basicAttackDamage') || 1) *
        (profile.damageMultiplier || 1) * criticalMultiplier,
    );
    const damageData = {
      id: 'xinyu_tang_basic_attack',
      name: profile.name,
      damageType: profile.damageType,
      damage: rawDamage,
      targeting: 'unit',
      buildingDamageMultiplier: xinyu.stats.buildingDamageModifier ?? 1,
    };
    const dealt = game.damageWithAbility(damageData, xinyu, victim, {
      actionId: `${actionId}:${victim.id}`,
      sourceActionType: basicAttackActionType,
      ranged: true,
      critical,
      criticalMultiplier,
    });
    totalDamage += dealt;
    game.notifyHeroHooks('onBasicAttackHit', xinyu, victim, dealt, profile);
  }
  return totalDamage;
}

function createHookAnimation(game, xinyu, target, profile, side, critical, criticalMultiplier, index) {
  const { pathPoints, pathDistances, pathLength, convergenceStartDistance, orientationAngle } =
    createHookPath(game, xinyu, target, profile, side);
  const animation = {
    kind: 'converging-hook-projectile',
    attacker: xinyu,
    target,
    elapsed: 0,
    duration: pathLength / profile.projectileSpeed,
    delaySeconds: xinyu.currentBasicAttackAnimationDelaySeconds || 0,
    pathPoints,
    pathDistances,
    pathLength,
    projectileOrientationAngle: orientationAngle,
    projectileHitboxOrientationAngle: orientationAngle,
    projectileSpriteRotationRadians: orientationAngle,
    projectileSpriteKey: profile.projectileSpriteKeys[index % profile.projectileSpriteKeys.length],
    projectileVisualWidth: profile.projectileVisualWidth,
    projectileVisualHeight: profile.projectileVisualHeight,
    projectileTrailWidth: profile.projectileVisualHeight,
    projectileTrailStartDistance: convergenceStartDistance,
    projectileColor: profile.projectileColor,
    onProjectileImpact: () => resolveHookImpact(
      game, xinyu, target, profile, pathPoints, orientationAngle, critical, criticalMultiplier, index,
    ),
  };
  game.board.attackAnimations.push(animation);
}

export function beforeBasicAttack(game, xinyu, target, profile) {
  if (xinyu.stats.id !== 'xinyu_tang' || !target || !profile.projectileSpriteKeys?.length) return undefined;
  const criticalChance = Math.max(0, Math.min(100, xinyu.effectiveAttributes.criticalChance || 0));
  const critical = profile.canCrit !== false && Math.random() * 100 < criticalChance;
  const criticalMultiplier = critical
    ? (150 + (xinyu.effectiveAttributes.criticalDamage || 0)) / 100
    : 1;
  xinyu.facing = Math.atan2(target.y - xinyu.y, target.x - xinyu.x);
  xinyu.focus = target;
  for (const [index, side] of [-1, 1].entries())
    createHookAnimation(game, xinyu, target, profile, side, critical, criticalMultiplier, index);
  return { handled: true, result: true };
}

export function createBasicAttackBehavior() {
  return { beforeBasicAttack };
}

export default createBasicAttackBehavior;
