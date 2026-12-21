import { HERO_STATS } from '../../../stats/heroes/susan/index.js';
import { collisionRadiusOf, edgeDistanceBetween, edgeDistanceToPoint } from '../../../combat/units/stats.js';

export const abilityId = 'susan_bond';

function isWithinFriendlyTurret(game, susan, target) {
  if (!target) return false;
  return [...game.board.turrets, ...game.board.towers].some((turret) =>
    turret.team === susan.team && turret.hp > 0 &&
    edgeDistanceBetween(turret, target) <= turret.attackRange,
  );
}

function bondAnchorAt(game, susan, data, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return game.board.troops
    .filter((unit) => unit !== susan && ((unit.team === 0 || unit.team === 1) || (unit.team === -1 && unit.stats.isNeutralMonster && !unit.wanderer)) && unit.hp > 0 &&
      !unit.burrowed && !unit.isUntargetable && !unit.stats.isBuilding &&
      Math.hypot(unit.x - x, unit.y - y) <= data.targetingRadius + collisionRadiusOf(unit))
    .filter((unit) => {
      const reach = isWithinFriendlyTurret(game, susan, unit) ? data.extendedRange : data.range;
      return edgeDistanceBetween(susan, unit) <= reach;
    })
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
}

function nearestEnemyInBondZone(game, susan, data, center) {
  if (!center) return null;
  return game.targetsFor(susan)
    .filter((unit) => unit.team !== susan.team && unit.hp > 0 && !unit.burrowed &&
      !unit.isUntargetable && !unit.stats?.isBuilding &&
      Math.hypot(unit.x - center.x, unit.y - center.y) <= data.targetingRadius + collisionRadiusOf(unit))
    .sort((a, b) => Math.hypot(a.x - center.x, a.y - center.y) - Math.hypot(b.x - center.x, b.y - center.y))[0] || null;
}

export function validateAbility(game, susan, data, _target, _card, x, y) {
  const anchor = bondAnchorAt(game, susan, data, x, y);
  if (!anchor) return { valid: false, message: 'Choose a landing area near a valid unit within Bond range.' };
  const reach = isWithinFriendlyTurret(game, susan, anchor) ? data.extendedRange : data.range;
  if (edgeDistanceToPoint(susan, x, y) > reach)
    return { valid: false, message: `Bond landing area is outside its ${reach}-unit range.` };
  const insideArena = x >= susan.collisionRadius && x <= game.board.width - susan.collisionRadius &&
    y >= susan.collisionRadius && y <= game.board.height - susan.collisionRadius;
  if (!insideArena || edgeDistanceToPoint(susan, x, y) > data.castRange ||
      !game.isPathSegmentClear({ x: susan.x, y: susan.y }, { x, y }, susan, game.board.troops))
    return { valid: false, message: 'Bond cannot land beyond an arena edge or fixed obstacle.' };
  return { valid: true };
}

export function castAbility(game, susan, _data, context) {
  const data = game.abilities[abilityId];
  const target = bondAnchorAt(game, susan, data, context.x, context.y);
  if (!target) return { handled: true };
  susan.susanBondTarget = target;
  susan.susanBondCenter = { x: context.x, y: context.y };
  susan.susanBondAbilityId = abilityId;
  susan.weaponSprite = 'susanPaddle';
  susan.waypoints = [{ x: context.x, y: context.y }];
  susan.dashingTo = null;
  susan.ignoreUnitCollisions = Boolean(data.leapOverUnits);
  susan.resolveUnitCollisionsOnStop = true;
  susan.isSusanBondJumping = true;
  susan.facing = Math.atan2(context.y - susan.y, context.x - susan.x);
  return { handled: true };
}

function finishBond(game, susan) {
  const data = game.abilities[abilityId];
  const center = susan.susanBondCenter || { x: susan.x, y: susan.y };
  const target = nearestEnemyInBondZone(game, susan, data, center);
  susan.susanBondTarget = null;
  susan.susanBondCenter = null;
  susan.isSusanBondJumping = false;
  const landedWithPaddle = Boolean(target);
  if (landedWithPaddle) susan.facing = Math.atan2(target.y - susan.y, target.x - susan.x);
  if (landedWithPaddle) game.board.attackAnimations.push({
    kind: 'melee',
    style: 'weapon-swing',
    weaponSprite: 'susanPaddle',
    attacker: susan,
    target,
    from: { x: susan.x, y: susan.y },
    damageType: 'physical',
    elapsed: 0,
    duration: game.abilities[abilityId].animationDuration,
  });
  const selectedForm = susan.susanForm || HERO_STATS.startingForm;
  susan.weaponSprite = game.abilities.susan_new_passion.choiceOptions.find((option) => option.value === selectedForm)?.imageKey;
  if (!landedWithPaddle) return;
  game.damageWithAbility(data, susan, target, { ranged: false });
  if (target.hp > 0 && target.addEffect)
    target.addEffect({
      id: `${data.id}-stun-${susan.id}`,
      type: 'stun',
      remainingTurns: data.stunDuration,
      sourceUnit: susan,
      sourceActionType: data.id,
    });
}

export function onDashComplete(game, susan) {
  if (susan.susanBondTarget) finishBond(game, susan);
  susan.susanBondAbilityId = null;
  susan.ignoreUnitCollisions = false;
}

export default { abilityId, validateAbility, castAbility, onDashComplete };
