import gauntletData from '../../../stats/heroes/alice/abilities/alice_gauntlet.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { collisionRadiusOf, edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = gauntletData.id;

export function getCastCosts(_game, _alice, _data, _target, card) {
  return card?.targetingOverride === 'direction'
    ? { apCost: 0, acCost: 0 }
    : { apCost: gauntletData.apCost, acCost: gauntletData.acCost };
}

export function castAbility(game, alice, _data, context) {
  if (context.card?.targetingOverride !== 'direction') {
    alice.addEffect({
      id: `${abilityId}-${alice.id}`,
      type: 'alice-gauntlet',
      category: 'buff',
      displayLabel: 'Gantelet · Bulle violette',
      iconUrl: ABILITY_ICON_URLS[abilityId],
      remainingTurns: gauntletData.duration,
      sourceUnit: alice,
      sourceActionType: abilityId,
      visual: {
        type: 'energy-bubble',
        color: '#b341ff',
        radiusMultiplier: 1.65,
        opacity: 0.3,
      },
    });
    return { handled: true };
  }

  const dx = context.x - alice.x;
  const dy = context.y - alice.y;
  const length = Math.hypot(dx, dy) || 1;
  const direction = { x: dx / length, y: dy / length };
  const waveDistance = gauntletData.waveRange + collisionRadiusOf(alice);
  const end = {
    x: alice.x + direction.x * waveDistance,
    y: alice.y + direction.y * waveDistance,
  };
  alice.facing = Math.atan2(direction.y, direction.x);
  game.board.projectiles.push({
    abilityId,
    caster: alice,
    source: alice,
    from: { x: alice.x, y: alice.y },
    targetPoint: end,
    progress: 0,
    elapsedSeconds: 0,
    customResolution: true,
    isAliceEnergyWave: true,
    actionInstanceId: context.actionId,
    visual: {
      kind: 'directional-energy-wave',
      spriteKey: 'aliceEnergyBolt',
      beamWidth: gauntletData.waveVisualWidth,
      color: '#ce75ff',
    },
  });
  return { handled: true };
}

export function modifyIncomingDamage(_game, alice, target, amount, source, context) {
  if (target !== alice) return null;
  const active = alice.effects.some((effect) => effect.type === 'alice-gauntlet' && effect.remainingTurns > 0);
  if (!active) return null;
  const sourceIsHated = source?.id === alice.hatedTargetId;
  const reduction = sourceIsHated || (context?.ranged && source &&
    edgeDistanceBetween(source, alice) > gauntletData.rangedReductionDistance)
    ? gauntletData.rangedDamageReduction
    : gauntletData.damageReduction;
  return { handled: true, target, amount: amount * (1 - reduction), owner: alice };
}

export function onEffectExpired(game, alice, target, effect) {
  if (target !== alice || effect.type !== 'alice-gauntlet' || effect.sourceUnit !== alice || alice.hp <= 0) return;
  const card = game.players[alice.team]?.abilityHand.addTemporary({
    kind: 'ability',
    abilityId,
    troopId: 'alice',
    name: 'Gantelet · Onde violette',
    apCost: 0,
    acCost: 0,
    color: '#a08cff',
    targetingOverride: 'direction',
    temporaryLabel: 'RECAST',
    temporaryId: `${abilityId}-recast-${alice.id}-${game.turns.turnNumber}`,
    expiresWithUnitId: alice.id,
    expiresAtTurn: game.turns.turnNumber + 2,
  });
  if (card) game.addEvent(`${alice.stats.name} peut réactiver Gantelet pendant 2 tours.`, alice.team);
}

function removeProjectile(game, projectile) {
  const index = game.board.projectiles.indexOf(projectile);
  if (index >= 0) game.board.projectiles.splice(index, 1);
}

export function onProjectileFrame(game, alice, projectile, dt) {
  if (projectile.abilityId !== abilityId || !projectile.isAliceEnergyWave) return undefined;
  if (alice.hp <= 0) {
    removeProjectile(game, projectile);
    return true;
  }

  projectile.elapsedSeconds += dt;
  projectile.progress = Math.max(0, Math.min(1,
    (projectile.elapsedSeconds - gauntletData.chargeDurationSeconds) /
    (gauntletData.animationDurationSeconds - gauntletData.chargeDurationSeconds),
  ));
  if (projectile.elapsedSeconds < gauntletData.animationDurationSeconds) return true;

  const impactData = {
    ...gauntletData,
    targeting: 'direction',
    targetTeam: 'enemy',
    range: gauntletData.waveRange,
    actionInstanceId: projectile.actionInstanceId,
  };
  const targets = game.directionalAbilityTargets(
    impactData,
    alice,
    projectile.targetPoint.x,
    projectile.targetPoint.y,
  ).filter((target) => {
    const stats = target.stats;
    if (!stats || !game.stats[stats.id] || stats.isMinion || stats.isSummon || stats.isBuilding || target.isClone || target.isDrone)
      return false;
    const range = target.id === alice.hatedTargetId ? gauntletData.hatedTargetArcRange : gauntletData.arcRange;
    return edgeDistanceBetween(alice, target) <= range;
  });

  if (targets.length) {
    const angle = Math.atan2(projectile.targetPoint.y - alice.y, projectile.targetPoint.x - alice.x);
    game.showDamageArea({
      kind: 'arc',
      x: alice.x,
      y: alice.y,
      angle,
      range: alice.hatedTargetId ? gauntletData.hatedTargetArcRange : gauntletData.arcRange,
      arcAngle: gauntletData.arcAngle,
      team: alice.team,
    });
  }

  for (const target of targets) {
    const shielded = target.effects?.some((effect) =>
      (effect.type === 'shield' || effect.type === 'momentum-shield') && effect.remainingAmount > 0);
    const impact = {
      ...impactData,
      scaling: Object.fromEntries(Object.entries(gauntletData.arcDamageScaling)
        .map(([attribute, value]) => [attribute, value * (shielded ? gauntletData.shieldDamageMultiplier : 1)])),
    };
    game.applyAbilityToTarget(impact, alice, target, null, { ranged: true });
  }
  removeProjectile(game, projectile);
  return true;
}

export default { abilityId, getCastCosts, castAbility, modifyIncomingDamage, onEffectExpired, onProjectileFrame };
