export function setMovementBlockStatus(unit, status) {
  if (!unit) return null;
  unit.movementBlockStatus = {
    ...status,
    detectedAt: new Date().toISOString(),
  };
  return unit.movementBlockStatus;
}

export function clearMovementBlockStatus(unit) {
  if (!unit?.movementBlockStatus) return false;
  delete unit.movementBlockStatus;
  return true;
}
