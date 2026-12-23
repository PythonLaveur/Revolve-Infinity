import data from '../../../stats/heroes/minoa/abilities/minoa_passion_rebelle.js';
import { HERO_STATS } from '../../../stats/heroes/minoa/index.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';

export const abilityId = data.id;

function validTarget(game, minoa, target) {
  return target === minoa || (target?.team === minoa.team && target.stats && !target.stats.isBuilding &&
    !target.stats.isMinion && !target.stats.isSummon && !target.stats.isNeutralMonster && !target.isClone && !target.isDrone &&
    target.effects.some((effect) => effect.type === 'minoa-ally-link' && effect.sourceUnit === minoa));
}

export function validateAbility(game, minoa, ability, target) {
  if (ability.id !== abilityId) return null;
  return validTarget(game, minoa, target)
    ? { valid: true }
    : { valid: false, message: 'Select Minoa or an allied hero linked by Toxic Attraction.' };
}

export function castAbility(game, minoa, ability, context) {
  if (ability.id !== abilityId) return null;
  const target = context.target;
  if (!validTarget(game, minoa, target)) return { handled: true };
  target.addEffect({
    id: `${abilityId}-shield-${target.id}-${game.turns.turnNumber}`,
    type: 'shield',
    displayLabel: 'Passion rebelle',
    remainingAmount: minoa.effectiveAttributes.apt * data.shieldScaling.apt,
    shieldDamageTypes: data.shieldDamageTypes,
    remainingTurns: data.duration,
    convertedReductionEffectIds: [],
    acGenerationBonusFraction: 0,
    iconUrl: EFFECT_ICON_URLS.minoaPassionRebelAc,
    sourceUnit: minoa,
    sourceActionType: abilityId,
  });
  return { handled: true };
}

export function onHostileEffectApplied(game, minoa, target, hostileEffect, source) {
  minoa = HERO_STATS.id === minoa?.stats?.id ? minoa : target.effects.find((effect) => effect.sourceActionType === abilityId)?.sourceUnit;
  if (!minoa) return;
  const shields = target.effects.filter((effect) => effect.sourceActionType === abilityId && effect.sourceUnit === minoa && effect.remainingAmount > 0);
  if (!shields.length || source?.team === target.team) return;
  const id = hostileEffect.id || hostileEffect.sourceActionId || hostileEffect.sourceActionType;
  if (!id) return;
  const reduction = Object.values(hostileEffect.statModifiers || {}).reduce((sum, multiplier) => sum + Math.max(0, 1 - Number(multiplier)), 0) +
    Math.max(0, 1 - Number(hostileEffect.multiplier || 1)) +
    Math.max(0, -(Number(hostileEffect.armor) || 0) / 100) +
    Math.max(0, -(Number(hostileEffect.magicResist) || 0) / 100);
  if (!reduction) return;
  for (const shield of shields) {
    shield.convertedReductionEffectIds ||= [];
    if (shield.convertedReductionEffectIds.includes(id)) continue;
    shield.convertedReductionEffectIds.push(id);
    shield.acGenerationBonusFraction += reduction * data.hostileReductionToAcGenerationFraction;
  }
}

export function onEffectDepleted(game, minoa, target, effect) {
  if (effect.sourceActionType !== abilityId || effect.sourceUnit !== minoa || effect.explosionResolved) return;
  effect.explosionResolved = true;
  const radius = data.explosionRadius;
  game.showDamageArea({ x: target.x, y: target.y, radius, team: minoa.team });
  for (const enemy of [...game.board.troops, ...game.board.turrets, ...game.board.towers]) {
    if (enemy.hp <= 0 || enemy.team === minoa.team || Math.hypot(enemy.x - target.x, enemy.y - target.y) > radius + collisionRadiusOf(enemy)) continue;
    game.damageWithAbility({ ...data, damageType: 'magic', scaling: data.explosionScaling, targeting: 'area', actionInstanceId: `${abilityId}:burst:${target.id}` }, minoa, enemy);
  }
}

export function onEffectExpired(game, minoa, target, effect) {
  if (effect.sourceActionType === abilityId) onEffectDepleted(game, minoa, target, effect);
}

export default { abilityId, validateAbility, castAbility, onHostileEffectApplied, onEffectDepleted, onEffectExpired };
