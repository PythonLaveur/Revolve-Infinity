import createPassiveBehavior, { heroId } from './passive.js';
import { ABILITY_BEHAVIORS } from './abilities/index.js';

export { heroId };

export default function createHeroBehavior() {
  return { heroId, ...createPassiveBehavior(), abilities: ABILITY_BEHAVIORS };
}
