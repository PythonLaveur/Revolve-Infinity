import data from '../../../stats/heroes/milo/abilities/milo_bombe_a_eau.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

function addPuddle(game, milo, x, y) {
  game.board.zones.push({ abilityId, caster: milo, team: milo.team, x, y, radius: data.radius,
    remainingTurns: data.puddleDurationTurns, puddle: true,
    visual: { spriteKey: 'miloWaterPuddle', fill: 'rgba(63, 193, 239, 0.18)', stroke: '#71e6ff', opacity: 0.9 } });
}

export function resolveDelayedStrike(game, milo, strike) {
  if (strike.abilityId !== abilityId) return false;
  game.showDamageArea({ x: strike.x, y: strike.y, radius: data.radius, team: milo.team });
  for (const target of game.board.troops.filter((unit) => unit.hp > 0 && unit.team !== milo.team &&
    !unit.burrowed && !unit.isUntargetable && movementTypeOf(unit) === 'ground' &&
    Math.hypot(unit.x - strike.x, unit.y - strike.y) <= data.radius + unit.collisionRadius)) {
    game.damageWithAbility(data, milo, target);
    const force = milo.effectiveScalingStats.atk * data.knockbackScaling.atk;
    game.knockbackTarget({ x: strike.x, y: strike.y }, target, force);
    target.addEffect({ id: `${abilityId}-slide-${strike.id}-${target.id}`, type: 'milo-bomb-slide',
      displayLabel: 'Water Bomb slide', iconUrl: EFFECT_ICON_URLS.miloWaterBomb,
      remainingTurns: data.slideStunTurns, sourceUnit: milo, sourceActionType: abilityId });
  }
  addPuddle(game, milo, strike.x, strike.y);
  return true;
}

function resolveSlideStun(game, unit) {
  const sliding = unit.effects.filter((effect) => effect.type === 'milo-bomb-slide' && effect.sourceActionType === abilityId);
  if (!sliding.length) return false;
  const puddle = game.board.zones.find((zone) => zone.puddle && Math.hypot(unit.x - zone.x, unit.y - zone.y) <= zone.radius + unit.collisionRadius);
  if (puddle) {
    unit.addEffect({ id: `${abilityId}-stun-${puddle.x}-${puddle.y}`, type: 'stun', remainingTurns: data.slideStunTurns,
      sourceUnit: sliding[0].sourceUnit, sourceActionType: abilityId, iconUrl: EFFECT_ICON_URLS.miloWaterBomb });
  }
  unit.effects = unit.effects.filter((effect) => !sliding.includes(effect));
  return Boolean(puddle);
}

export function onPostMovementFrame(game, unit) {
  resolveSlideStun(game, unit);
}

export function onTurnEnd(game, unit) {
  resolveSlideStun(game, unit);
}

export default { abilityId, resolveDelayedStrike, onPostMovementFrame, onTurnEnd };
