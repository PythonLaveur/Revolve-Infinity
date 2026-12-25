import data from '../../../stats/heroes/zvenko/abilities/zvenko_hymne_patriotique.js';
import { HERO_STATS } from '../../../stats/heroes/zvenko/index.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

export function castAbility(game, zvenko, ability) {
  if (ability.id !== abilityId) return null;
  const flowers = game.board.troops.filter((unit) => unit.isZvenkoSunflower && unit.team === zvenko.team && unit.hp > 0);
  const allies = game.board.troops.filter((unit) => unit.team === zvenko.team && unit.hp > 0 &&
    flowers.some((flower) => Math.hypot(unit.x - flower.x, unit.y - flower.y) <= HERO_STATS.hymne.radius + unit.collisionRadius));
  for (const ally of allies) ally.addEffect({
    id: `${abilityId}-${zvenko.id}`, type: 'jungle-penetration', category: 'buff',
    displayLabel: 'Hymne patriotique', armorPenPercent: HERO_STATS.hymne.armorPenFlat + zvenko.armorPenPercent * HERO_STATS.hymne.armorPenZvenkoFraction,
    seedFraction: HERO_STATS.hymne.allySeedFraction, remainingSeconds: HERO_STATS.hymne.durationSeconds,
    refreshOnly: true, sourceUnit: zvenko, sourceActionType: abilityId,
    iconUrl: EFFECT_ICON_URLS.zvenkoSeeds,
  });
  game.addEvent(`${allies.length} allies received Hymne patriotique.`, zvenko.team);
  return { handled: true };
}

export default { abilityId, castAbility };
