export function deploymentCompanionPositions(stats, x, y, team) {
  const formation = stats?.deploymentFormation?.companions;
  if (!formation?.count || !formation.statsId) return [];
  const spacing = formation.spacing;
  if (!Number.isFinite(spacing) || spacing <= 0) return [];
  const facing = team === 0 ? Math.PI : 0;
  const forward = { x: Math.cos(facing), y: Math.sin(facing) };
  const lateral = { x: -forward.y, y: forward.x };

  if (formation.shape === 'rear-triangle' && formation.count === 2) {
    const rearDistance = spacing * Math.sqrt(3) / 2;
    const halfWidth = spacing / 2;
    return [-1, 1].map((side) => ({
      troopId: formation.statsId,
      x: x - forward.x * rearDistance + lateral.x * halfWidth * side,
      y: y - forward.y * rearDistance + lateral.y * halfWidth * side,
    }));
  }

  const rearDistance = spacing;
  return Array.from({ length: formation.count }, (_, index) => {
    const lateralOffset = (index - (formation.count - 1) / 2) * spacing;
    return {
      troopId: formation.statsId,
      x: x - forward.x * rearDistance + lateral.x * lateralOffset,
      y: y - forward.y * rearDistance + lateral.y * lateralOffset,
    };
  });
}
