import { HERO_STATS } from '../../stats/heroes/kaguya/index.js';
export { HERO_STATS };
import { scaleDamage } from '../../combat/units/damage.js';

export const heroId = 'kaguya';
export function healAllies(game, kaguya, resolvedTarget, allies, profile) {
  const recipients = [
    resolvedTarget,
    ...allies
      .filter(
        (ally) =>
          ally !== resolvedTarget &&
          ally.hp < ally.maxHp &&
          kaguya.distanceToEdge(ally) <= kaguya.attackRange,
      )
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp),
  ].slice(0, (profile.healTargets || 0) + 1);
  const healAmount = Math.round(
    (profile.healFlat || 0) + scaleDamage(kaguya.effectiveScalingStats, profile.healScaling || {}),
  );
  let totalHealed = 0;
  for (const ally of recipients) {
    const healed = game.applyHealing(
      ally,
      Math.round(healAmount * game.allyBonusMultiplier(ally)),
      kaguya,
    );
    totalHealed += healed;
  }
  kaguya.focus = resolvedTarget;
  return totalHealed;
}
export function attackLog(game, kaguya, _targetName, healed) {
  if (kaguya.stats.targetPreference !== 'allies' || healed <= 0) return null;
  return `${game.teamName(kaguya.team)} ${kaguya.stats.name} restored ${healed} HP to allies`;
}
export default function createHeroBehavior() { return { heroId, healAllies, attackLog }; }
