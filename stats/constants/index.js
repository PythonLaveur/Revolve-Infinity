import { GLOBAL_PARAMS } from './global.js';
import { getMapParams } from '../maps/index.js';
export const GAME_PARAMS = { ...GLOBAL_PARAMS, ...getMapParams('arena_1') };
export default GAME_PARAMS;
