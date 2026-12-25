import { HERO_STATS, PASSIVE_STATS } from '../../stats/heroes/hugo/index.js';
export { HERO_STATS };
export const heroId = 'hugo';

export function addEnergy(game, hero, amount) {
  if (amount <= 0) return;
  game.gainEnergy(hero, amount, 'hugo-energy');
  const threshold = PASSIVE_STATS.resourceThreshold;
  while (hero.energy >= threshold) {
    game.consumeEnergy(hero, threshold, 'change-of-turf');
    const patch = game.board.grassPatches.find((active) => active.owner === hero);
    if (patch) {
      patch.x = hero.x;
      patch.y = hero.y;
      patch.remainingTurns = 10;
    } else {
      game.board.grassPatches.push({ owner: hero, team: hero.team, x: hero.x, y: hero.y, radius: 68, remainingTurns: 10 });
    }
    game.addEvent(`${game.teamName(hero.team)} ${hero.stats.name} triggers Change of Turf and creates a grass patch.`, hero.team);
  }
}

export function onDamaged(game, hero, healthDamage) {
  if (healthDamage > 0) addEnergy(game, hero, (healthDamage / hero.maxHp) * 100);
}

export function onBasicAttack(game, hero) { addEnergy(game, hero, 10); }

export default function createHeroBehavior() {
  return { heroId, onDamaged, onBasicAttack };
}
