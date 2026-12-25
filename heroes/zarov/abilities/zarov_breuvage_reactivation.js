import data from '../../../stats/heroes/zarov/abilities/zarov_breuvage_imperial.js';
import reactivationData from '../../../stats/heroes/zarov/abilities/zarov_breuvage_reactivation.js';
import { EffectSystem } from '../../../combat/effects/system.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = reactivationData.id;

export function validateAbility(_game, zarov, ability) {
  if (ability.id !== abilityId) return null;
  if (!zarov.effects.some((effect) => effect.id === `${data.id}-${zarov.id}`))
    return { valid: false, message: 'Zarov is not drinking.' };
  return null;
}

export function castAbility(game, zarov, ability, context) {
  if (ability.id !== abilityId) return null;
  const drink = zarov.effects.find((effect) => effect.id === `${data.id}-${zarov.id}`);
  if (!drink) return { handled: true };
  const burnTurns = Math.max(1, drink.remainingTurns || 1);
  const targets = game.directionalAbilityTargets(game.abilities[abilityId], zarov, context.x, context.y);
  for (const target of targets) {
    target.addEffect({
      id: `${abilityId}-burn-${zarov.id}-${target.id}`,
      type: 'damage-over-time', category: 'debuff', displayLabel: 'Vodka enflammée',
      iconUrl: EFFECT_ICON_URLS.zarovVodka,
      damageType: 'magic',
      damagePerTurnCurrentHealthFraction: data.burnCurrentHealthFraction,
      remainingTurns: burnTurns,
      sourceUnit: zarov,
      sourceActionType: abilityId,
    });
  }
  const slowMultiplier = Number(drink.multiplier) || 1;
  EffectSystem.remove(zarov, (effect) => effect === drink);
  if (slowMultiplier < 1) zarov.addEffect({
    id: `${abilityId}-after-slow-${zarov.id}-${game.turns.turnNumber}`,
    type: 'move-speed', category: 'debuff', displayLabel: 'Lenteur après le breuvage',
    multiplier: slowMultiplier,
    remainingTurns: 2,
    sourceUnit: zarov,
    sourceActionType: abilityId,
  });
  game.addEvent(`${zarov.stats.name} spits burning vodka.`, zarov.team);
  return { handled: true };
}

export default { abilityId, validateAbility, castAbility };
