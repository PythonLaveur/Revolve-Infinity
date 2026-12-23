export function boundaryZoneContains(zone, x, y, margin = 0) {
  const radius = Math.max(0, (Number(zone.radius) || 0) - margin);
  const dx = Math.abs(x - zone.x); const dy = Math.abs(y - zone.y);
  if (zone.shape === 'hex')
    return dx <= radius && dy <= Math.sqrt(3) * radius / 2 && Math.sqrt(3) * dx + dy <= Math.sqrt(3) * radius;
  return Math.hypot(dx, dy) <= radius;
}

export function unitInsideBoundaryZone(zone, unit) {
  if (zone.participantIds?.includes(unit?.id)) return true;
  return boundaryZoneContains(zone, unit?.x, unit?.y);
}

export function boundaryZoneBlocksMovement(board, unit, x, y, radius = unit?.collisionRadius || 0) {
  for (const zone of board?.boundaryZones || []) {
    if (zone.active === false) continue;
    const participant = zone.participantIds?.includes(unit?.id);
    const currentlyInside = unitInsideBoundaryZone(zone, unit);
    const nextInside = boundaryZoneContains(zone, x, y, radius);
    if ((participant && !nextInside) || (!participant && !currentlyInside && nextInside)) return true;
  }
  return false;
}

function pointToSegmentDistance(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared > 0
    ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
    : 0;
  return Math.hypot(point.x - (start.x + dx * t), point.y - (start.y + dy * t));
}

function distanceToBoundaryZoneInterior(zone, point, margin = 0) {
  const radius = Math.max(0, (Number(zone.radius) || 0) - margin);
  if (boundaryZoneContains(zone, point.x, point.y, margin)) return 0;
  if (zone.shape !== 'hex') return Math.max(0, Math.hypot(point.x - zone.x, point.y - zone.y) - radius);
  const vertices = Array.from({ length: 6 }, (_, index) => {
    const angle = index * Math.PI / 3;
    return { x: zone.x + radius * Math.cos(angle), y: zone.y + radius * Math.sin(angle) };
  });
  let distance = Infinity;
  for (let index = 0; index < vertices.length; index++)
    distance = Math.min(distance, pointToSegmentDistance(point, vertices[index], vertices[(index + 1) % vertices.length]));
  return distance;
}

// A participant cannot path to a target when every legal attack/sight position
// lies beyond the boundary. Report that as an intentional arena restriction,
// rather than a terrain pathfinding failure.
export function boundaryZoneRestrictingTarget(board, unit, target, approachDistance = 0) {
  if (!unit || !target) return null;
  for (const zone of board?.boundaryZones || []) {
    if (zone.active === false || !zone.participantIds?.includes(unit.id)) continue;
    const targetDistance = distanceToBoundaryZoneInterior(zone, target, unit.collisionRadius || 0);
    if (targetDistance > approachDistance) return zone;
  }
  return null;
}

export function boundaryZoneEffectMultiplier(board, source, target, key = 'damageMultiplier') {
  let multiplier = 1;
  for (const zone of board?.boundaryZones || []) {
    if (zone.active === false || !source || !target) continue;
    if (unitInsideBoundaryZone(zone, source) !== unitInsideBoundaryZone(zone, target))
      multiplier *= Number.isFinite(zone[key]) ? zone[key] : 1;
  }
  return multiplier;
}

export function boundaryZonePriorityMultiplier(board, source, target, sourcePosition = null) {
  let multiplier = 1;
  for (const zone of board?.boundaryZones || []) {
    if (zone.active === false || !source || !target) continue;
    const sourceInside = sourcePosition
      ? zone.participantIds?.includes(source.id) || boundaryZoneContains(zone, sourcePosition.x, sourcePosition.y)
      : unitInsideBoundaryZone(zone, source);
    if (!sourceInside && unitInsideBoundaryZone(zone, target))
      multiplier *= Number.isFinite(zone.outsideTargetPriorityMultiplier) ? zone.outsideTargetPriorityMultiplier : 1;
  }
  return multiplier;
}
