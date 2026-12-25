import { HERO_STATS } from '../../stats/heroes/medhi/index.js';
import { PASSIVE_STATS } from '../../stats/heroes/medhi/passive.js';
import { HERO_PASSIVE_ICON_URLS } from '../../assets/heroes/ability_icons.js';

export { HERO_STATS };
export const heroId = 'medhi';

const isAllyHero = (unit, medhi) => unit && unit !== medhi && unit.team === medhi.team &&
  unit.hp > 0 && !unit.stats?.isBuilding && !unit.stats?.isMinion && !unit.stats?.isNeutralMonster &&
  !unit.stats?.isSummon;

function movementBonusFor(medhi, ally) {
  const passive = PASSIVE_STATS;
  const healingBonusPercent = Math.max(0,
    (medhi.movementSpeedMultiplier - 1) * passive.healBonusSelfMovementMultiplier +
    (ally.movementSpeedMultiplier - 1) * passive.healBonusTargetMovementMultiplier +
    Math.max(0, ally.acGenerationMultiplier - 1) * passive.healBonusTargetAcMultiplier,
  );
  return passive.rescueMovementBaseBonus + healingBonusPercent * passive.rescueMovementPerHealingPercentPoint;
}

export function healAllies(game, medhi, resolvedTarget, allies, profile) {
  const target = resolvedTarget;
  if (!isAllyHero(target, medhi)) return 0;
  const bonusFraction = Math.max(0,
    (medhi.movementSpeedMultiplier - 1) * PASSIVE_STATS.healBonusSelfMovementMultiplier +
    (target.movementSpeedMultiplier - 1) * PASSIVE_STATS.healBonusTargetMovementMultiplier +
    Math.max(0, target.acGenerationMultiplier - 1) * PASSIVE_STATS.healBonusTargetAcMultiplier,
  ) / 100;
  const amount = Math.round((profile.healFlat || 0) + medhi.effectiveScalingStats.force * (profile.healScaling?.force || 0));
  const healed = game.applyHealing(target, amount * (1 + bonusFraction) * game.allyBonusMultiplier(target), medhi);
  medhi.focus = target;
  return healed;
}

export function onFrameUpdate(_game, medhi) {
  const focus = medhi.focus;
  const qualifies = isAllyHero(focus, medhi) && focus.hp / focus.maxHp < PASSIVE_STATS.rescueHealthFraction && medhi.isMoving();
  const existing = medhi.effects.find((effect) => effect.id === `medhi-rescue-${medhi.id}`);
  if (!qualifies) {
    if (existing) medhi.effects = medhi.effects.filter((effect) => effect !== existing);
    return;
  }
  const multiplier = 1 + movementBonusFor(medhi, focus);
  if (existing) existing.multiplier = multiplier;
  else medhi.addEffect({
    id: `medhi-rescue-${medhi.id}`, type: 'move-speed', category: 'buff',
    displayLabel: 'Secours', multiplier, sourceUnit: medhi,
    iconUrl: HERO_PASSIVE_ICON_URLS.medhi,
  });
}

export function modifyIncomingDamage(_game, medhi, target, amount, _source) {
  const transfer = medhi.effects.find((effect) => effect.type === 'medhi-transfusion-self');
  if (transfer && target === medhi) return { handled: true, target, amount: amount * (transfer.damageTakenMultiplier ?? 1), owner: medhi };
  return null;
}

export function modifyPreMitigationDamage(game, medhi, target, amount, _source, flags = {}) {
  const aura = medhi.effects.find((effect) => effect.type === 'medhi-good-mood-aura');
  const laughter = target?.effects?.find((effect) => effect.type === 'medhi-rire' && effect.sourceUnit === medhi);
  if (!aura || !laughter || target.team !== medhi.team ||
      Math.hypot(target.x - medhi.x, target.y - medhi.y) > aura.radius + (target.collisionRadius || 0)) return null;
  const data = game.abilities[aura.sourceActionType] || {};
  const rawFlags = flags || {};
  const dot = rawFlags.damageOverTime || rawFlags.damagePerTurn || rawFlags.delayedDamage;
  const reduction = medhi.effectiveAttributes.apt * (data.auraDamageReductionAptMultiplier || 0) *
    (dot ? (data.auraDamageOverTimeMultiplier || 1) : 1);
  return { handled: true, target, amount: Math.max(0, amount - reduction), owner: medhi };
}

export default function createPassiveBehavior() {
  return { healAllies, onFrameUpdate, modifyIncomingDamage, modifyPreMitigationDamage };
}
