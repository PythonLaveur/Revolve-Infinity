import { HERO_STATS } from '../../stats/heroes/macron/index.js';
import { applyResistance, scaleDamage } from '../../combat/units/damage.js';
import { effectWeightOf } from '../../combat/units/effect_weight.js';

export { HERO_STATS };
export const heroId = 'macron';

const isChampion = (unit) => Boolean(unit?.stats && !unit.stats.isMinion && !unit.stats.isSummon && !unit.stats.isBuilding && !unit.stats.isNeutralMonster && !unit.isClone && !unit.isDrone && !unit.isSummon);

function stealStat(game, macron, victim, attribute, fraction, duration, attackId) {
  if (!victim?.addEffect || victim.hp <= 0) return;
  const amount = Math.max(0, (victim.effectiveAttributes?.[attribute] ?? victim.stats?.[attribute] ?? 0) * fraction);
  if (!amount) return;
  const effectId = `macron-steal-${attribute}-${attackId}`;
  victim.addEffect({ id: effectId, type: 'stat-steal', category: 'debuff', displayLabel: `-${attribute.toUpperCase()} stolen`, flatStatModifiers: { [attribute]: -amount }, remainingTurns: duration, sourceUnit: macron });
  macron.addEffect({ id: effectId, type: 'stat-steal', category: 'buff', displayLabel: `+${attribute.toUpperCase()} stolen`, flatStatModifiers: { [attribute]: amount }, remainingTurns: duration, sourceUnit: macron });
}

function chooseChampionTarget(game, macron, attribute, arena) {
  let candidates = game.targetsFor(macron).filter((target) => isChampion(target) && target.hp > 0 && macron.canTarget(target) && macron.attackDistanceTo(target) <= macron.attackRange);
  if (arena && arena.macronId === macron.id) {
    const target = game.board.troops.find((unit) => unit.id === arena.targetId && unit.hp > 0);
    return target && candidates.includes(target) ? target : null;
  }
  candidates.sort((a, b) => (b.effectiveAttributes?.[attribute] ?? b.stats[attribute] ?? 0) - (a.effectiveAttributes?.[attribute] ?? a.stats[attribute] ?? 0) || macron.attackDistanceTo(a) - macron.attackDistanceTo(b));
  return candidates[0] || null;
}

function beforeBasicAttack(game, macron, _target, profile) {
  const arena = game.board.macronArena;
  const inArena = Boolean(arena && arena.macronId === macron.id);
  const baseProjectiles = profile.projectiles || [];
  const volleyPattern = inArena ? (profile.arenaVolleyPattern || []) : [];
  const projectiles = inArena && volleyPattern.length
    ? volleyPattern.map((index) => baseProjectiles[index]).filter(Boolean)
    : baseProjectiles;
  let total = 0;
  const hitTargets = [];
  for (const [index, projectile] of projectiles.entries()) {
    const attribute = projectile.stealAttribute;
    const target = chooseChampionTarget(game, macron, attribute, arena);
    if (!target) continue;
    game.startBasicAttackAnimation(macron, target, {
      ...projectile,
      projectileColor: projectile.damageType === 'magic' ? '#4c91ff' : '#f64e68',
      projectileHandSide: projectile.handSide,
      animationDelaySeconds: inArena ? index * profile.arenaVolleySpacingSeconds : 0,
    });
    const rawBase = scaleDamage(macron.effectiveScalingStats, projectile.scaling);
    const effective = macron.effectiveAttributes;
    const isCritical = Math.random() * 100 < Math.max(0, Math.min(100, effective.criticalChance || 0));
    const criticalMultiplier = isCritical ? (150 + (effective.criticalDamage || 0)) / 100 : 1;
    const raw = rawBase * criticalMultiplier;
    const resistance = projectile.damageType === 'magic' ? target.magicResist : target.armor;
    const penetration = projectile.damageType === 'magic' ? macron.flatMagicPen : macron.flatArmorPen;
    const damage = Math.round(applyResistance(raw, resistance, projectile.damageType, penetration, projectile.damageType === 'magic' ? macron.magicPenPercent : macron.armorPenPercent));
    const dealt = game.applyDamage(target, damage, macron, { ranged: true, damageType: projectile.damageType, actionId: `${macron.currentCombatActionId}:${index}`, sourceActionType: 'basic-attack', critical: isCritical, criticalMultiplier, mitigationRatio: raw > 0 ? Math.max(0, Math.min(1, damage / raw)) : 1 });
    total += dealt;
    hitTargets.push(target);
    const stealMultiplier = inArena ? profile.arenaStealMultiplier : 1;
    stealStat(game, macron, target, attribute, profile.stealFraction * stealMultiplier, profile.stealDurationTurns, `${macron.currentCombatActionId}:${index}`);
  }
  macron.focus = hitTargets[0] || null;
  game.applyHeroHook(macron, 'onBasicAttack', macron.focus, total, profile, hitTargets);
  game.board.removeDefeated();
  game.resolveStructureOutcomes();
  return { handled: true, result: total };
}

function onTurnStart(game, macron) {
  if (macron.hp / macron.maxHp > 0.5) game.gainEnergy(macron, HERO_STATS.passive.energyPerTurnAboveHalfHealth, 'macron-passive');
  else game.loseEnergy(macron, HERO_STATS.passive.energyLossPerTurnBelowHalfHealth, 'macron-passive');
}

function onAttacked(game, _observer, target) {
  if (target?.stats?.id === heroId) game.loseEnergy(target, HERO_STATS.passive.energyLossPerDamageEvent, 'macron-passive');
}

function onHostileEffectApplied(game, _observer, target) {
  if (target?.stats?.id === heroId) game.loseEnergy(target, HERO_STATS.passive.energyLossPerHostileEffect, 'macron-passive');
}

function onHealingReceived(game, _observer, target, source) {
  if (target?.stats?.id === heroId && source && source !== target && source.team === target.team)
    game.gainEnergy(target, HERO_STATS.passive.energyPerAllySupport, 'macron-passive');
}

function onBeneficialEffectApplied(game, _observer, target, _effect, source) {
  if (target?.stats?.id === heroId && source && source !== target && source.team === target.team)
    game.gainEnergy(target, HERO_STATS.passive.energyPerAllySupport, 'macron-passive');
}

function onHealthDamage(game, _observer, target, source) {
  if (source?.stats?.id !== heroId || target?.team === source.team || target?.hp > 0) return;
  game.gainEnergy(source, HERO_STATS.passive.energyPerKill * effectWeightOf(target), 'macron-passive');
}

export default function createPassiveBehavior() {
  return { beforeBasicAttack, onTurnStart, onAttacked, onHostileEffectApplied, onHealingReceived, onBeneficialEffectApplied, onHealthDamage };
}
