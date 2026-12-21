import { CONTROL_EFFECT_TYPES, MOVEMENT_CONTROL_EFFECT_TYPES } from '../../../combat/effects/catalog.js';
import { empoweredEnergy } from './helpers.js';

export const abilityId = 'david_lisnard_voici_le_coupable';

function clearMarkedTargetControls(game, david, markedTarget) {
  for (const ally of game.board.troops) {
    if (ally.team !== david.team || ally.hp <= 0) continue;
    const before = ally.effects.length;
    ally.effects = ally.effects.filter((effect) =>
      !(effect.sourceUnit === markedTarget && CONTROL_EFFECT_TYPES.includes(effect.type)),
    );
    if (ally.effects.length === before) continue;
    ally.stunned = ally.effects.some((effect) => MOVEMENT_CONTROL_EFFECT_TYPES.includes(effect.type));
  }
}

function cleanseAtThreshold(game, david, markedTarget, mark) {
  if (!Number.isFinite(mark.cleanseThreshold) || mark.cleanseTriggered || markedTarget.hp / Math.max(1, markedTarget.maxHp) > mark.cleanseThreshold)
    return;
  mark.cleanseTriggered = true;
  clearMarkedTargetControls(game, david, markedTarget);
  game.addEvent(`${david.stats.name}'s mark freed allies from ${markedTarget.stats?.name || 'the marked target'}'s controls.`, david.team);
}

export function castAbility(game, david, data, context) {
  const target = context.target;
  const spent = empoweredEnergy(david, data, game);
  target.addEffect({
    id: `${data.id}-silence-${david.id}`,
    type: 'silence',
    remainingTurns: data.silenceDuration,
    sourceUnit: david,
    sourceActionId: context.actionId || data.actionInstanceId || data.id,
    sourceActionType: data.id,
  });
  target.addEffect({
    id: `${data.id}-mark-${david.id}`,
    type: 'david-culpable-mark',
    displayLabel: 'Voici le coupable',
    category: 'debuff',
    isNegative: true,
    remainingTurns: data.markDuration,
    storedDamage: 0,
    storedDamageRatio: data.storedDamageRatio,
    cleanseThreshold: spent >= data.empoweredEnergyThreshold
      ? data.empoweredCleanseThresholdBase + spent * data.empoweredCleanseThresholdPerEnergy
      : null,
    sourceUnit: david,
    sourceActionId: context.actionId || data.actionInstanceId || data.id,
    sourceActionType: data.id,
  });
  const mark = target.effects.find((effect) => effect.id === `${data.id}-mark-${david.id}`);
  if (mark) cleanseAtThreshold(game, david, target, mark);
  return { handled: true };
}

export function onHealthDamage(game, david, damagedTarget, source, healthDamage) {
  if (source !== david || damagedTarget === david || healthDamage <= 0) return;
  for (const mark of damagedTarget.effects?.filter((effect) => effect.type === 'david-culpable-mark' && effect.sourceUnit === david) || []) {
    mark.storedDamage += healthDamage;
    cleanseAtThreshold(game, david, damagedTarget, mark);
  }
}

export function onEffectExpired(game, david, target, effect) {
  if (effect.type !== 'david-culpable-mark') return;
  const caster = effect.sourceUnit || david;
  if (target.hp <= 0 || !(effect.storedDamage > 0)) return;
  const raw = Math.round(effect.storedDamage * effect.storedDamageRatio);
  if (raw > 0) game.damageWithAbility({
    id: abilityId,
    name: 'Voici le coupable',
    targeting: 'unit',
    damage: raw,
    damageType: 'magic',
    structureDamageMultiplier: 0.5,
    scaling: {},
  }, caster, target, { actionId: abilityId });
  game.addEvent(`${caster.stats.name}'s mark detonated on ${target.stats?.name || 'the target'}.`, caster.team);
}

export default { abilityId, castAbility, onHealthDamage, onEffectExpired };
