import { PASSIVE_STATS } from '../../stats/heroes/claire/index.js';
import { HERO_STATS } from '../../stats/heroes/claire/index.js';
import { HERO_PASSIVE_ICON_URLS } from '../../assets/heroes/ability_icons.js';

export { HERO_STATS };
export const heroId = 'claire';

function addTailwind(unit, claire, duration) {
  if (!unit || unit.hp <= 0 || (Number.isFinite(duration) && duration <= 0)) return;
  unit.addEffect({
    id: `claire-tailwind-${claire.id}`,
    type: 'buff-amplification',
    category: 'buff',
    displayLabel: 'Vent arrière',
    iconUrl: HERO_PASSIVE_ICON_URLS.claire,
    amount: PASSIVE_STATS.temporaryBuffAmplification,
    ...(Number.isFinite(duration) ? { remainingTurns: duration } : {}),
    sourceUnit: claire,
    sourceActionType: 'claire_surpression',
    movementTowardEnemySide: true,
    movementUnderEnemyTurret: true,
    movementBonusBase: PASSIVE_STATS.movementBonusBase,
    movementBonusAptRatio: PASSIVE_STATS.movementBonusAptRatio,
  });
}

export function onDeployed(_game, claire) {
  if (claire.stats.id !== heroId) return;
  addTailwind(claire, claire, Infinity);
}

export function onBasicAttack(game, claire, target, _damage, profile, hitTargets = []) {
  if (claire.stats.id !== heroId || !target || !profile.aoeRadius) return;
  const surpression = claire.effects.find((effect) => effect.type === 'claire-surpression');
  if (!surpression) return;
  const radius = profile.aoeRadius * claire.skillStatMultiplier('basicAttackRadius');
  const allies = [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((unit) => unit.team === claire.team && unit.hp > 0 &&
      Math.hypot(unit.x - target.x, unit.y - target.y) <= radius + (unit.collisionRadius || unit.radius || 0));
  for (const ally of allies)
    if (ally !== claire) addTailwind(ally, claire, surpression.remainingTurns);
}

export default function createPassiveBehavior() {
  return { onDeployed, onBasicAttack };
}
