import { GAME_PARAMS } from '../stats/constants/index.js';

export function jungleCampPositions(arena, campCount) {
  const inset = Math.min(GAME_PARAMS.jungle.campWallInset, arena.height / 2);
  const { innerTurretDepthFromEdge, outerTurretDepthFromEdge } = GAME_PARAMS.arena;
  const depthBetweenTurrets = (innerTurretDepthFromEdge + outerTurretDepthFromEdge) / 2;
  const sideYs = [inset, arena.height - inset];
  const positions = sideYs.flatMap((y) => [
    { x: depthBetweenTurrets, y },
    { x: arena.width - depthBetweenTurrets, y },
  ]);
  return positions.slice(0, Math.max(0, campCount));
}
