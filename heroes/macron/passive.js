import { HERO_STATS } from '../../stats/heroes/macron/index.js';
import { PASSIVE_STATS } from '../../stats/heroes/macron/passive.js';
import { effectWeightOf } from '../../combat/units/effect_weight.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';

export { HERO_STATS };
export const heroId = 'macron';

const isChampion = (unit) => Boolean(unit?.stats && !unit.stats.isMinion && !unit.stats.isSummon && !unit.stats.isBuilding && !unit.stats.isNeutralMonster && !unit.isClone && !unit.isDrone && !unit.isSummon);

function stealStat(game, macron, victim, attribute, fraction, duration, attackId) {
  if (!victim?.addEffect || victim.hp <= 0) return;
  const amount = Math.max(0, (victim.effectiveAttributes?.[attribute] ?? victim.stats?.[attribute] ?? 0) * fraction);
  if (!amount) return;
  const effectId = `macron-steal-${attribute}-${attackId}`;
  const iconUrl = EFFECT_ICON_URLS[attribute === 'apt' ? 'macronAptSteal' : 'macronAtkSteal'];
  victim.addEffect({ id: effectId, type: 'stat-steal', category: 'debuff', displayLabel: `${attribute.toUpperCase()} stolen`, iconUrl, flatStatModifiers: { [attribute]: -amount }, remainingTurns: duration, sourceUnit: macron });
  macron.addEffect({ id: effectId, type: 'stat-steal', category: 'buff', displayLabel: `${attribute.toUpperCase()} stolen`, iconUrl, flatStatModifiers: { [attribute]: amount }, remainingTurns: duration, sourceUnit: macron });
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
  const attackGroup = {
    pendingCount: 0,
    attacker: macron,
    primaryTarget: null,
    profile: { ...profile },
    totalDamage: 0,
    hitTargets: [],
  };
  let predictedDamage = 0;
  for (const [index, projectile] of projectiles.entries()) {
    const attribute = projectile.stealAttribute;
    const target = chooseChampionTarget(game, macron, attribute, arena);
    if (!target) continue;
    const stealMultiplier = inArena ? profile.arenaStealMultiplier : 1;
    predictedDamage += game.queueBasicAttackProjectile(macron, target, {
      ...projectile,
      projectileColor: projectile.damageType === 'magic' ? '#4c91ff' : '#f64e68',
      projectileHandSide: projectile.handSide,
      animationDelaySeconds: inArena ? index * profile.arenaVolleySpacingSeconds : 0,
    }, {
      attackGroup,
      actionId: `${macron.currentCombatActionId}:${index}`,
      metadata: {
        stealAttribute: projectile.stealAttribute,
        stealFraction: profile.stealFraction * stealMultiplier,
        stealDurationTurns: profile.stealDurationTurns,
      },
    });
    attackGroup.primaryTarget ||= target;
  }
  macron.focus = attackGroup.primaryTarget;
  return { handled: true, result: predictedDamage };
}

function onBasicAttackProjectileHit(game, macron, target, _damage, _profile, projectileResolution) {
  if (macron.stats.id !== heroId || !target || target.hp <= 0) return;
  const metadata = projectileResolution?.metadata;
  if (!metadata?.stealAttribute) return;
  stealStat(game, macron, target, metadata.stealAttribute, metadata.stealFraction,
    metadata.stealDurationTurns, projectileResolution.actionId);
}

function onTurnStart(game, macron) {
  if (macron.hp / macron.maxHp > 0.5) game.gainEnergy(macron, PASSIVE_STATS.energyPerTurnAboveHalfHealth, 'macron-passive');
  else game.loseEnergy(macron, PASSIVE_STATS.energyLossPerTurnBelowHalfHealth, 'macron-passive');
}

function onAttacked(game, _observer, target) {
  if (target?.stats?.id === heroId) game.loseEnergy(target, PASSIVE_STATS.energyLossPerDamageEvent, 'macron-passive');
}

function onHostileEffectApplied(game, _observer, target) {
  if (target?.stats?.id === heroId) game.loseEnergy(target, PASSIVE_STATS.energyLossPerHostileEffect, 'macron-passive');
}

function onHealingReceived(game, _observer, target, source) {
  if (target?.stats?.id === heroId && source && source !== target && source.team === target.team)
    game.gainEnergy(target, PASSIVE_STATS.energyPerAllySupport, 'macron-passive');
}

function onBeneficialEffectApplied(game, _observer, target, _effect, source) {
  if (target?.stats?.id === heroId && source && source !== target && source.team === target.team)
    game.gainEnergy(target, PASSIVE_STATS.energyPerAllySupport, 'macron-passive');
}

function onHealthDamage(game, _observer, target, source) {
  if (source?.stats?.id !== heroId || target?.team === source.team || target?.hp > 0) return;
  game.gainEnergy(source, PASSIVE_STATS.energyPerKill * effectWeightOf(target), 'macron-passive');
}

export default function createPassiveBehavior() {
  return { beforeBasicAttack, onBasicAttackProjectileHit, onTurnStart, onAttacked, onHostileEffectApplied, onHealingReceived, onBeneficialEffectApplied, onHealthDamage };
}
