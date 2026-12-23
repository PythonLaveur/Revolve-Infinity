export function movementTypeOf(unit) {
  if (unit?.effects?.some((effect) => effect.type === 'hoovering')) return 'ground';
  return unit?.airborne || unit?.stats?.movementType === 'air' ? 'air' : 'ground';
}

export function isHoovering(unit) {
  return Boolean(unit?.effects?.some((effect) => effect.type === 'hoovering') ||
    (unit?.hoovering && movementTypeOf(unit) !== 'air'));
}

export function unitSizeOf(unit) {
  const size = Number(unit?.size ?? unit?.stats?.size ?? 1);
  return Number.isFinite(size) ? size : 1;
}

export function unitsShareCollisionPlane(first, second) {
  if (movementTypeOf(first) !== movementTypeOf(second)) return false;
  if (isHoovering(first) && unitSizeOf(second) < 0.7) return false;
  if (isHoovering(second) && unitSizeOf(first) < 0.7) return false;
  return true;
}
