import { heroId, onTurnEnd as passiveTurnEnd } from './passive.js';
import createPassiveBehavior from './passive.js';
import { ABILITY_BEHAVIORS } from './abilities/index.js';
import taille from './abilities/amelie_taille.js';
import camera from './abilities/amelie_vous_etes_filmes.js';
export { heroId };
export default function createHeroBehavior() {
  return {
    heroId,
    ...createPassiveBehavior(),
    onTurnEnd(game, amelie) {
      passiveTurnEnd(game, amelie);
      camera.onTurnEnd(game, amelie);
    },
    onDashComplete: taille.onDashComplete,
    abilities: ABILITY_BEHAVIORS,
  };
}
