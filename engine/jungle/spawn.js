import { GAME_PARAMS } from '../../data/game_parameters.js';

export function jungleCampPositions(arena, campCount) {
  const perSide = Math.ceil(campCount / 2);
  const inset = Math.min(GAME_PARAMS.jungle.campWallInset, arena.height / 2);
  const endInset = Math.max(0, Math.min(0.49, GAME_PARAMS.jungle.campAlongSideInsetFraction)) * arena.width;
  const alongSideXs = Array.from({ length: perSide }, (_, index) =>
    perSide === 1
      ? arena.width / 2
      : endInset + index * (arena.width - endInset * 2) / (perSide - 1),
  );
  const positions = [];
  const sideYs = [inset, arena.height - inset];
  for (const y of sideYs) {
    for (const x of alongSideXs) positions.push({ x, y });
  }
  return positions.slice(0, campCount);
}
