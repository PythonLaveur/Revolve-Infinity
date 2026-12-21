import { HERO_STATS } from '../../stats/heroes/rayka/index.js';
import { createRaykaThunderstorm } from './abilities/rayka_storm.js';
export { HERO_STATS };
export const heroId = 'rayka';

export function beforeBasicAttack(game, rayka, target, profile) {
  if (!profile.thunderstorm) return null;
  createRaykaThunderstorm(game, rayka, target.x, target.y);
  rayka.focus = target;
  return { handled: true, result: 0 };
}

export function attackLog(game, rayka, targetName) {
  return `${game.teamName(rayka.team)} ${rayka.stats.name} summoned a thunderstorm at ${targetName}`;
}
export default function createHeroBehavior() {
  return { heroId, beforeBasicAttack, attackLog };
}
