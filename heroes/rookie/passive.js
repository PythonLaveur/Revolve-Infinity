import { HERO_STATS } from '../../stats/heroes/rookie/index.js';
export { HERO_STATS };
import { applyRookieMark } from './marks.js';
export const heroId = 'rookie';
export function onBasicAttack(game, troop, target) {
  if (troop.stats.basicAttack.applyRookieMark) applyRookieMark(game, troop, target);
}
export default function createHeroBehavior() { return { heroId, onBasicAttack }; }
