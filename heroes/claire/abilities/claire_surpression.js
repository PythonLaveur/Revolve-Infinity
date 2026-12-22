import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';

export const abilityId = 'claire_surpression';

export function castAbility(_game, claire, data) {
  claire.addEffect({
    id: `${data.id}-${claire.id}`,
    type: 'claire-surpression',
    category: 'buff',
    displayLabel: 'Surpression',
    iconUrl: ABILITY_ICON_URLS[abilityId],
    visual: data.visual,
    statModifiers: {
      basicAttackRadius: data.basicAttackRadiusMultiplier,
      basicAttackDamage: data.basicAttackDamageMultiplier,
    },
    remainingTurns: data.duration,
    sourceUnit: claire,
    sourceActionType: data.id,
  });
  return { handled: true };
}

export default { abilityId, castAbility };
