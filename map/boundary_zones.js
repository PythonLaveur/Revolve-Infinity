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

export function boundaryZoneEffectMultiplier(board, source, target, key = 'damageMultiplier') {
  let multiplier = 1;
  for (const zone of board?.boundaryZones || []) {
    if (zone.active === false || !source || !target) continue;
    if (unitInsideBoundaryZone(zone, source) !== unitInsideBoundaryZone(zone, target))
      multiplier *= Number.isFinite(zone[key]) ? zone[key] : 1;
  }
  return multiplier;
}

export function boundaryZonePriorityMultiplier(board, source, target) {
  let multiplier = 1;
  for (const zone of board?.boundaryZones || []) {
    if (zone.active === false || !source || !target) continue;
    if (!unitInsideBoundaryZone(zone, source) && unitInsideBoundaryZone(zone, target))
      multiplier *= Number.isFinite(zone.outsideTargetPriorityMultiplier) ? zone.outsideTargetPriorityMultiplier : 1;
  }
  return multiplier;
}
