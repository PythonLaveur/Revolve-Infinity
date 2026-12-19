import { ARENA_1_PARAMS } from './arena_1.js';

export { ARENA_1_PARAMS };
export const MAPS = Object.freeze({ arena_1: ARENA_1_PARAMS });
export function getMapParams(mapId = 'arena_1') {
  const params = MAPS[mapId];
  if (!params) throw new Error(`Unknown map parameter sheet: ${mapId}`);
  return params;
}
