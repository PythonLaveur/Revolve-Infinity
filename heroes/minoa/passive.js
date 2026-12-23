import { HERO_STATS } from '../../stats/heroes/minoa/index.js';

export { HERO_STATS };
export const heroId = 'minoa';

export function onTeamTurnStart(game, minoa) {
  if (minoa.hp <= 0 || game.turns.currentTeam !== minoa.team) return;
  const enemies = game.targetsFor(minoa);
  minoa.focus = null;
  minoa.focus = minoa.selectTarget(enemies, { maxRange: minoa.sightRange });
}

export default function createPassiveBehavior() {
  return { onTeamTurnStart };
}
