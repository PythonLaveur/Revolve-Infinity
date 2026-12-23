import { Troop } from '../../../combat/units/troop.js';
import { HERO_STATS } from '../../../stats/heroes/trump/index.js';

export const abilityId = 'trump_build_the_wall';

export function validateAbility(_game, trump, data, _target, _card, x, y) {
  if (data.id !== abilityId) return;
  const distance = Math.hypot(x - trump.x, y - trump.y);
  if (distance > data.castRange) return { valid: false, message: `Both wall points must be within ${data.castRange} units of Trump` };
  if (trump.pendingWallStart && Math.hypot(x - trump.pendingWallStart.x, y - trump.pendingWallStart.y) < 1)
    return { valid: false, message: 'Choose a second point away from the first' };
}

export function cancelAbilityTargeting(_game, trump, id) {
  if (id === abilityId) trump.pendingWallStart = null;
}

function segmentCountForDistance(distance, data) {
  return Math.max(1, Math.min(data.maxSegments, Math.round(distance / data.segmentLength)));
}

function orientationAsset(theta) {
  const degrees = ((theta * 180 / Math.PI) % 180 + 180) % 180;
  if (degrees < 22.5 || degrees >= 157.5) return { key: 'trumpWallHorizontal', baseAngle: 0 };
  if (degrees < 67.5) return { key: 'trumpWallMinus45', baseAngle: Math.PI / 4 };
  if (degrees < 112.5) return { key: 'trumpWallVertical', baseAngle: Math.PI / 2 };
  return { key: 'trumpWallPlus45', baseAngle: -Math.PI / 4 };
}

export function getCastCosts(_game, trump, data, _target, _card, x, y) {
  if (data.id !== abilityId) return;
  if (!trump.pendingWallStart) return { apCost: 0, acCost: 0 };
  const distance = Math.hypot(x - trump.pendingWallStart.x, y - trump.pendingWallStart.y);
  const segmentCount = segmentCountForDistance(distance, data);
  return { apCost: data.apBaseCost + data.apCostPerSegment * segmentCount, acCost: data.acCost };
}

export function castAbility(game, trump, data, context) {
  if (data.id !== abilityId) return;
  if (!trump.pendingWallStart) {
    trump.pendingWallStart = { x: context.x, y: context.y };
    return { handled: true, keepCard: true, continueTargeting: true,
      previewData: { start: trump.pendingWallStart }, message: 'Choose the second wall point' };
  }
  const start = trump.pendingWallStart;
  const dx = context.x - start.x, dy = context.y - start.y;
  const distance = Math.hypot(dx, dy);
  const segmentCount = segmentCountForDistance(distance, data);
  const angle = Math.atan2(dy, dx);
  const center = { x: (start.x + context.x) / 2, y: (start.y + context.y) / 2 };
  const sprite = orientationAsset(angle);
  const diagonalExtent = (data.segmentLength + data.segmentWidth) / Math.sqrt(2);
  const spriteWidth = sprite.key === 'trumpWallHorizontal'
    ? data.segmentLength
    : sprite.key === 'trumpWallVertical' ? data.segmentWidth : diagonalExtent;
  const spriteHeight = sprite.key === 'trumpWallHorizontal'
    ? data.segmentWidth
    : sprite.key === 'trumpWallVertical' ? data.segmentLength : diagonalExtent;
  const segmentHp = Math.round(
    trump.maxHp * data.segmentHpFromMaxHp + trump.effectiveScalingStats.apt * data.segmentHpFromApt,
  );
  const segmentStats = {
    id: 'trump_wall_segment', name: 'Trump Wall Segment', icon: 'W', isBuilding: true,
    isDestructibleObstacle: true, isPhysicalObstacle: true, mobileBuilding: false,
    blocksMovementForTeams: [1 - trump.team], blocksMovementTypes: ['ground'],
    attackStyle: 'none', attackTypes: [], basicAttack: null, targetPriority: -100,
    directTargetable: true, areaDamageable: true, size: 1, hp: segmentHp,
    force: 0, atk: 0, apt: 0, armor: 0, magicResist: 0, range: 0, sight: 0,
    movement: 0, initialAC: 0, acPerTurn: 0, attackCost: Infinity, mass: 100,
    movementType: 'ground', collisionShape: { type: 'capsule', length: data.segmentLength, width: data.segmentWidth },
    visuals: {
      bodySpriteKey: sprite.key,
      bodySpriteWidth: spriteWidth,
      bodySpriteHeight: spriteHeight,
      bodySpritePreOriented: true,
      bodySpriteBaseAngle: sprite.baseAngle,
    },
  };
  for (let index = 0; index < segmentCount; index++) {
    const offset = (index - (segmentCount - 1) / 2) * data.segmentLength;
    const wall = new Troop(segmentStats, trump.team, center.x + Math.cos(angle) * offset, center.y + Math.sin(angle) * offset);
    wall.facing = angle;
    wall.isPhysicalObstacle = true;
    wall.isDestructibleObstacle = true;
    wall.directTargetable = true;
    wall.obstacleGroupId = `${trump.id}-${game.turns.turnNumber}-wall`;
    wall.detourThresholdTurns = data.detourThresholdTurns;
    wall.expiresAtTurn = game.turns.turnNumber + data.durationTurns;
    wall.collisionShape = segmentStats.collisionShape;
    wall.blocksMovementForTeams = segmentStats.blocksMovementForTeams;
    wall.blocksMovementTypes = segmentStats.blocksMovementTypes;
    game.addTroop(wall, { resolve: false, registerWithPlayer: false });
  }
  trump.pendingWallStart = null;
  return { handled: true };
}

export default { abilityId, validateAbility, getCastCosts, cancelAbilityTargeting, castAbility };
