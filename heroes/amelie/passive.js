import { HERO_STATS } from '../../stats/heroes/amelie/index.js';
export { HERO_STATS };
export const heroId = 'amelie';

export function onTurnEnd(game, amelie) {
  if (amelie.stats.id !== heroId || amelie.hp <= 0) return;
  const cameraActive = amelie.effects.some((effect) => effect.type === 'amelie-camera');
  const personalRegenMultiplier = cameraActive ? 2 : 1;
  game.applyHealing(
    amelie,
    amelie.maxHp * HERO_STATS.passive.healthRegenPerGlobalTurnFraction * personalRegenMultiplier,
    amelie,
  );
  for (const ally of game.board.troops) {
    if (ally.team !== amelie.team || ally.hp <= 0 || ally === amelie) continue;
    const shared = ally.effects.find((effect) =>
      effect.type === 'amelie-shared-regeneration' && effect.sourceUnit === amelie,
    );
    if (!shared) continue;
    const shield = ally.effects.find((effect) =>
      effect.type === 'shield' && effect.sourceUnit === amelie && effect.id.startsWith('amelie_selfie_solidaire-'),
    );
    if (shield) game.applyHealing(ally, amelie.maxHp * HERO_STATS.passive.healthRegenPerGlobalTurnFraction, amelie);
  }
}

export default function createPassiveBehavior() { return { onTurnEnd }; }
