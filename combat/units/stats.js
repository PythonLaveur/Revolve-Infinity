import { GAME_PARAMS } from '../../stats/constants/index.js';

export const ARENA_TILE_SIZE = GAME_PARAMS.arena.tileSize;
export const RADIUS_PER_SIZE = ARENA_TILE_SIZE / 2;

export function collisionRadiusOf(target) {
  return target?.radius ?? target?.collisionRadius ?? (target?.stats ? RADIUS_PER_SIZE : 0);
}

function collisionCapsuleOf(target) {
  const shape = target?.collisionShape || target?.stats?.collisionShape;
  if (shape?.type !== 'capsule' || !(shape.length > 0) || !(shape.width > 0)) return null;
  const halfSegment = Math.max(0, (shape.length - shape.width) / 2);
  const angle = Number(target.facing) || 0;
  const dx = Math.cos(angle) * halfSegment;
  const dy = Math.sin(angle) * halfSegment;
  return {
    radius: shape.width / 2,
    start: { x: target.x - dx, y: target.y - dy },
    end: { x: target.x + dx, y: target.y + dy },
  };
}

function closestPointOnSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const progress = lengthSquared > 0
    ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
    : 0;
  return { x: start.x + dx * progress, y: start.y + dy * progress };
}

// Returns penetration and a normal pointing from a toward b. Circular units
// can collide exactly with a capsule prop without inflating its narrow side.
export function collisionContact(a, b) {
  const radiusA = collisionRadiusOf(a);
  const radiusB = collisionRadiusOf(b);
  const capsuleA = collisionCapsuleOf(a);
  const capsuleB = collisionCapsuleOf(b);
  if (capsuleA && !capsuleB) {
    const closest = closestPointOnSegment(b, capsuleA.start, capsuleA.end);
    const dx = b.x - closest.x;
    const dy = b.y - closest.y;
    const distance = Math.hypot(dx, dy);
    let normal;
    if (distance < 1e-7) {
      const angle = (Number(a.facing) || 0) + Math.PI / 2;
      normal = { x: Math.cos(angle), y: Math.sin(angle) };
    } else {
      normal = { x: dx / distance, y: dy / distance };
    }
    return {
      overlap: capsuleA.radius + radiusB - distance,
      normal,
    };
  }
  if (capsuleB && !capsuleA) {
    const closest = closestPointOnSegment(a, capsuleB.start, capsuleB.end);
    const dx = closest.x - a.x;
    const dy = closest.y - a.y;
    const distance = Math.hypot(dx, dy);
    let normal;
    if (distance < 1e-7) {
      const angle = (Number(b.facing) || 0) + Math.PI / 2;
      normal = { x: Math.cos(angle), y: Math.sin(angle) };
    } else {
      normal = { x: dx / distance, y: dy / distance };
    }
    return {
      overlap: radiusA + capsuleB.radius - distance,
      normal,
    };
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  return {
    overlap: radiusA + radiusB - distance,
    normal: distance > 1e-7 ? { x: dx / distance, y: dy / distance } : { x: 1, y: 0 },
  };
}

export function distanceToCollisionCapsule(point, target) {
  const capsule = collisionCapsuleOf(target);
  if (!capsule) return Math.max(0, Math.hypot(point.x - target.x, point.y - target.y) - collisionRadiusOf(target));
  const closest = closestPointOnSegment(point, capsule.start, capsule.end);
  return Math.max(0, Math.hypot(point.x - closest.x, point.y - closest.y) - capsule.radius);
}

export function isBuildingTarget(target) {
  return Boolean(
    target &&
    (target.stats?.isBuilding || target.stats?.countsAsBuilding || target.isBuilding || target.layer || target.type === 'base' || !target.stats),
  );
}

export function isImmobileBuilding(target) {
  return Boolean(target?.stats?.isBuilding && !target.stats.mobileBuilding);
}

export function edgeDistanceBetween(source, target) {
  if (target?.collisionShape?.type === 'capsule')
    return Math.max(0, distanceToCollisionCapsule({ x: source.x, y: source.y }, target) - collisionRadiusOf(source));
  if (source?.collisionShape?.type === 'capsule')
    return Math.max(0, distanceToCollisionCapsule({ x: target.x, y: target.y }, source) - collisionRadiusOf(target));
  return Math.max(
    0,
    Math.hypot(source.x - target.x, source.y - target.y) - collisionRadiusOf(source) - collisionRadiusOf(target),
  );
}

export function edgeDistanceToPoint(source, x, y) {
  return Math.max(0, Math.hypot(source.x - x, source.y - y) - collisionRadiusOf(source));
}

export class TroopStats {
  constructor(data) {
    Object.assign(this, data);
    this.aggro ??= 1;
    this.size ??= 1;
  }
}
