import { applyResistance } from '../../../combat/units/damage.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';

export const abilityId = 'momentum_shield';

function detonateMomentumShield(game, owner, recipient, shield) {
  if (shield.detonated) return;
  shield.detonated = true;
  const momentum = recipient.momentumMagnitude || 0;
  recipient.clearMomentum();
  const radius = shield.momentumRadius || 54.4;
  const rawDamage = Math.round(momentum * (shield.momentumDamagePerUnit ?? 0.5));
  if (rawDamage <= 0) return;
  game.showDamageArea({ x: recipient.x, y: recipient.y, radius, team: owner.team });
  const enemies = [
    ...game.board.enemyTargets(owner.team),
    game.neutralDragonTargetFor(owner.team),
  ].filter(Boolean);
  const alsoHitsAir = game.board.troops.some((unit) =>
    unit.team !== owner.team && unit.hp > 0 && movementTypeOf(unit) === 'air' &&
    Math.hypot(unit.x - recipient.x, unit.y - recipient.y) <= radius + unit.collisionRadius,
  );
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || Math.hypot(enemy.x - recipient.x, enemy.y - recipient.y) > radius + (enemy.radius || enemy.collisionRadius || 0)) continue;
    const armor = enemy.armor ?? enemy.stats?.armor ?? 0;
    const structureMultiplier = !enemy.stats || enemy.isArenaStructure
      ? (owner.stats.structureDamageMultiplier ?? 1)
      : 1;
    const damage = applyResistance(rawDamage, armor, 'physical') * structureMultiplier;
    game.applyDamage(enemy, damage, owner, {
      ignoreRanged: true, skipFragile: true, skipDamageMitigationHooks: true,
      damageType: 'physical',
      alsoHitsAir,
      mitigationRatio: rawDamage > 0 ? Math.max(0, Math.min(1, applyResistance(rawDamage, armor, 'physical') / rawDamage)) : 1,
    });
  }
  game.board.impacts.push({ x: recipient.x, y: recipient.y, radius, duration: 0.45,
    remainingSeconds: 0.45, kind: 'momentum-burst', team: owner.team });
  game.addEvent(`${game.teamName(owner.team)} ${owner.stats.name}'s Momentum Shield releases ${Math.round(momentum)} momentum for ${rawDamage} physical area damage.`, owner.team);
  game.resolveStructureOutcomes();
}

export function onEffectDepleted(game, owner, target, effect) {
  if (effect.type === 'momentum-shield') detonateMomentumShield(game, effect.sourceUnit || owner, target, effect);
}

export function onEffectExpired(game, owner, target, effect) {
  if (effect.type === 'momentum-shield') detonateMomentumShield(game, effect.sourceUnit || owner, target, effect);
}

export default { abilityId, onEffectDepleted, onEffectExpired };
