import gauntletData from '../../../stats/heroes/alice/abilities/alice_gauntlet.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { collisionRadiusOf, edgeDistanceBetween } from '../../../combat/units/stats.js';
import { GAME_PARAMS } from '../../../stats/constants/index.js';

export const abilityId = gauntletData.id;

export function castAbility(_game, alice) {
  alice.addEffect({
    id: `${abilityId}-${alice.id}`,
    type: 'alice-gauntlet',
    displayLabel: 'Gantelet',
    iconUrl: ABILITY_ICON_URLS[abilityId],
    remainingTurns: gauntletData.duration,
    sourceUnit: alice,
    sourceActionType: abilityId,
  });
  return { handled: true };
}

export function modifyIncomingDamage(_game, alice, target, amount, source, context) {
  if (target !== alice) return null;
  const active = alice.effects.some((effect) => effect.type === 'alice-gauntlet' && effect.remainingTurns > 0);
  if (!active) return null;
  const sourceIsHated = source?.id === alice.hatedTargetId;
  const longRangeShot = context?.ranged && source && edgeDistanceBetween(source, alice) > gauntletData.rangedReductionDistance;
  const reduction = sourceIsHated || longRangeShot
    ? gauntletData.rangedDamageReduction
    : gauntletData.damageReduction;
  return { handled: true, target, amount: amount * (1 - reduction), owner: alice };
}

function angleDifference(first, second) {
  return Math.atan2(Math.sin(first - second), Math.cos(first - second));
}

export function onEffectExpired(game, alice, target, effect) {
  if (target !== alice || effect.type !== 'alice-gauntlet' || effect.sourceUnit !== alice) return;
  const halfArc = gauntletData.arcAngle * Math.PI / 360;
  const candidates = [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((enemy) => enemy.hp > 0 && enemy.team !== alice.team && game.stats[enemy.stats?.id])
    .filter((enemy) => enemy.stats && !enemy.stats.isMinion && !enemy.stats.isSummon && !enemy.stats.isBuilding && !enemy.isClone && !enemy.isDrone)
    .filter((enemy) => {
      const direction = Math.atan2(enemy.y - alice.y, enemy.x - alice.x);
      const range = enemy.id === alice.hatedTargetId ? gauntletData.hatedTargetArcRange : gauntletData.arcRange;
      const radius = collisionRadiusOf(enemy);
      const anglePadding = Math.asin(Math.min(1, radius / Math.max(1, Math.hypot(enemy.x - alice.x, enemy.y - alice.y))));
      return edgeDistanceBetween(alice, enemy) <= range &&
        Math.abs(angleDifference(direction, alice.facing || 0)) <= halfArc + anglePadding;
    });
  for (const enemy of candidates) {
    const shielded = enemy.effects?.some((active) =>
      (active.type === 'shield' || active.type === 'momentum-shield') && active.remainingAmount > 0);
    const scaling = Object.fromEntries(Object.entries(gauntletData.arcDamageScaling)
      .map(([attribute, value]) => [attribute, value * (shielded ? gauntletData.shieldDamageMultiplier : 1)]));
    game.board.projectiles.push({
      abilityId, caster: alice, source: alice, targetUnit: enemy,
      from: { x: alice.x, y: alice.y }, progress: 0, customResolution: true,
      actionInstanceId: `${abilityId}:expiration:${game.turns.turnNumber}:${alice.id}`,
      damageScaling: scaling,
      visual: { kind: 'sprite', spriteKey: 'aliceEnergyBolt', size: 31 },
    });
  }
}

export function onProjectileFrame(game, alice, projectile, dt) {
  if (projectile.abilityId !== abilityId || !projectile.customResolution) return undefined;
  const target = projectile.targetUnit;
  if (!target || target.hp <= 0) {
    const index = game.board.projectiles.indexOf(projectile);
    if (index >= 0) game.board.projectiles.splice(index, 1);
    return true;
  }
  const distance = Math.hypot(target.x - projectile.from.x, target.y - projectile.from.y) || 1;
  projectile.progress += GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond * dt / distance;
  if (projectile.progress < 1) return true;
  const data = {
    ...gauntletData,
    actionInstanceId: projectile.actionInstanceId,
    scaling: projectile.damageScaling,
  };
  game.damageWithAbility(data, alice, target, { ranged: true });
  if (target.hp > 0)
    target.addEffect({
      id: `${abilityId}-silence-${alice.id}`, type: 'silence', remainingTurns: gauntletData.silenceDuration,
      sourceUnit: alice, sourceActionType: abilityId,
    });
  const index = game.board.projectiles.indexOf(projectile);
  if (index >= 0) game.board.projectiles.splice(index, 1);
  return true;
}

export default { abilityId, castAbility, modifyIncomingDamage, onEffectExpired, onProjectileFrame };
