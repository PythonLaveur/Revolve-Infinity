import createPassiveBehavior, { heroId } from './passive.js';
import { ABILITY_BEHAVIORS } from './abilities/index.js';
import createBasicAttackBehavior from './basic_attack.js';

export { heroId };
export default function createHeroBehavior() {
  return { heroId, ...createPassiveBehavior(), ...createBasicAttackBehavior(), abilities: ABILITY_BEHAVIORS };
}
