import shield from './abilities/trump_dragon_shield.js';
import breath from './abilities/trump_dragon_breath.js';
import blessing from './abilities/trump_dragon_blessing.js';

export const heroId = 'trump_dragon';
export default function createRedeemedDragonBehavior() {
  return {
    heroId,
    abilities: {
      trump_dragon_shield: shield,
      trump_dragon_breath: breath,
      trump_dragon_blessing: blessing,
    },
  };
}
