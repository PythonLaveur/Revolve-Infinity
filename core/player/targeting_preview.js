/** Resolve the visible radius for a noisy aim point, preserving a committed first click. */
export function getOrbitRadiusPreview({
  aimPoint,
  origin,
  fixedRadius = null,
  currentRadius = null,
  maxRadius,
  maxChange = 0,
}) {
  const requestedRadius = Number.isFinite(fixedRadius)
    ? fixedRadius
    : Math.hypot(aimPoint.x - origin.x, aimPoint.y - origin.y);
  const minimum = Number.isFinite(currentRadius) ? Math.max(0, currentRadius - maxChange) : 0;
  const maximum = Number.isFinite(currentRadius)
    ? Math.min(maxRadius, currentRadius + maxChange)
    : maxRadius;
  return Math.max(minimum, Math.min(maximum, requestedRadius));
}
