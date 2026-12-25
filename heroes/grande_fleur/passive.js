import { PASSIVE_STATS } from '../../stats/heroes/grande_fleur/index.js';
import { HERO_STATS } from '../../stats/heroes/grande_fleur/index.js';
import { edgeDistanceToPoint } from '../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';

export const heroId = 'grande_fleur';

export function aimPrecisionMultiplier(_game, flower, ability, caster, point) {
  const targeting = ability?.targeting;
  if (!caster || !point || caster.team === flower.team || !['area', 'direction'].includes(targeting)) return 1;
  return edgeDistanceToPoint(flower, point.x, point.y) <= flower.attackRange
    ? PASSIVE_STATS.precisionMultiplier
    : 1;
}

export function onDeployed(_game, flower) {
  flower.grandeFleurLifetimeRemaining = HERO_STATS.buildingLifetimeTurns;
  flower.addEffect({
    id: `grande-fleur-radiance-${flower.id}`,
    type: 'grande-fleur-radiance',
    category: 'buff',
    displayLabel: 'Radiance aveuglante',
    iconUrl: EFFECT_ICON_URLS.grandeFleurPassive,
    activeUntilRemoved: true,
    sourceUnit: flower,
  });
}

export function onTurnEnd(game, flower) {
  if (flower.team !== game.turns.currentTeam || flower.hp <= 0) return;
  flower.grandeFleurLifetimeRemaining ??= HERO_STATS.buildingLifetimeTurns;
  flower.grandeFleurLifetimeRemaining -= 1;
  if (flower.grandeFleurLifetimeRemaining <= 0)
    game.applyDamage(flower, flower.hp, null, { damageType: 'true', sourceActionType: 'building-lifetime' });
}

export default function createPassiveBehavior() {
  return { aimPrecisionMultiplier, onDeployed, onTurnEnd };
}
