import { edgeDistanceBetween } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = 'medhi_transfusion';

export function validateAbility(game, medhi, data, target) {
  if (data.id !== abilityId) return;
  if (!target || target === medhi || target.hp <= 0 || target.isUntargetable || target.burrowed || target.stats?.isBuilding ||
      !game.board.troops.includes(target) || edgeDistanceBetween(medhi, target) > data.castRange)
    return { valid: false, message: 'Choisis une unité vivante à moins de 56 unités.' };
  return { valid: true };
}

export function castAbility(game, medhi, data, context) {
  if (data.id !== abilityId) return;
  const target = context.target;
  if (!target || target.hp <= 0) return { handled: true };
  for (const unit of [medhi, target])
    unit.effects = unit.effects.filter((effect) => !effect.id?.startsWith(`medhi-transfusion-${medhi.id}-`));
  const duration = data.linkDuration;
  const healingMultiplier = medhi.medhiImpactHitEnemy ? 1 + data.linkHealingBonusOnImpactHit : 1;
  medhi.addEffect({
    id: `medhi-transfusion-${medhi.id}-source`, type: 'medhi-transfusion-self', category: 'buff',
    displayLabel: 'Transfert sanguin', remainingTurns: duration, sourceUnit: medhi, sourceActionType: abilityId,
    damageTakenMultiplier: data.selfDamageMultiplier,
    linkedUnit: target,
    iconUrl: EFFECT_ICON_URLS.medhiDamageReduction,
    visual: { type: 'tether', color: '#e32f47', width: 3.5 },
  });
  target.addEffect({
    id: `medhi-transfusion-${medhi.id}-target`, type: target.team === medhi.team ? 'medhi-transfusion-ally' : 'medhi-transfusion-enemy',
    category: target.team === medhi.team ? 'buff' : 'debuff', displayLabel: 'Transfert sanguin',
    remainingTurns: duration, sourceUnit: medhi, linkedUnit: medhi, sourceActionType: abilityId,
    healingFraction: data.linkHealingFraction * healingMultiplier,
    ...(target.team !== medhi.team ? { statModifiers: { damage: data.enemyDamageDealtMultiplier } } : {}),
  });
  medhi.medhiTransferTarget = target;
  medhi.medhiImpactHitEnemy = false;
  return { handled: true };
}

export function onTurnEnd(game, medhi) {
  const sourceEffect = medhi.effects.find((effect) => effect.type === 'medhi-transfusion-self');
  const target = medhi.medhiTransferTarget;
  if (!sourceEffect) {
    medhi.medhiTransferTarget = null;
    return;
  }
  if (!target || target.hp <= 0 || !target.effects.some((effect) => effect.sourceUnit === medhi &&
      (effect.type === 'medhi-transfusion-ally' || effect.type === 'medhi-transfusion-enemy')) ||
      edgeDistanceBetween(medhi, target) > game.abilities[abilityId].tetherMaximumDistance) {
    medhi.effects = medhi.effects.filter((effect) => effect !== sourceEffect);
    if (target) target.effects = target.effects.filter((effect) => effect.sourceUnit !== medhi ||
      !['medhi-transfusion-ally', 'medhi-transfusion-enemy'].includes(effect.type));
    medhi.medhiTransferTarget = null;
    return;
  }
  const link = target.effects.find((effect) => effect.sourceUnit === medhi && effect.type === 'medhi-transfusion-ally');
  if (link) game.applyHealing(target, target.maxHp * link.healingFraction, medhi);
}

export function onEffectExpired(_game, medhi, target, effect) {
  if (effect.type !== 'medhi-transfusion-self' && effect.type !== 'medhi-transfusion-ally' && effect.type !== 'medhi-transfusion-enemy') return;
  const linked = effect.type === 'medhi-transfusion-self' ? medhi.medhiTransferTarget : effect.sourceUnit;
  if (linked) linked.effects = linked.effects.filter((active) => active.sourceUnit !== medhi ||
    !['medhi-transfusion-ally', 'medhi-transfusion-enemy'].includes(active.type));
  medhi.effects = medhi.effects.filter((active) => active.type !== 'medhi-transfusion-self');
  medhi.medhiTransferTarget = null;
}

export default { abilityId, validateAbility, castAbility, onTurnEnd, onEffectExpired };
