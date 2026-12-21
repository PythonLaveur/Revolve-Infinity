import { addEnergy } from '../passive.js';

export const abilityId = 'bodyguard';

function wallSegment(hero, wall) {
  const centerX = hero.x + Math.cos(wall.angle) * (wall.frontOffset || 22);
  const centerY = hero.y + Math.sin(wall.angle) * (wall.frontOffset || 22);
  const perpendicular = wall.angle + Math.PI / 2;
  const halfLength = wall.length / 2;
  return {
    start: { x: centerX - Math.cos(perpendicular) * halfLength, y: centerY - Math.sin(perpendicular) * halfLength },
    end: { x: centerX + Math.cos(perpendicular) * halfLength, y: centerY + Math.sin(perpendicular) * halfLength },
  };
}

export function activateAbility(_game, hero, data, target) {
  if (!data.hugoWall) return false;
  const angle = hero.facing ?? (hero.team === 0 ? 0 : Math.PI);
  hero.addEffect({
    id: `${data.id}-wall`, type: 'line-barrier', displayLabel: 'Guard Wall', selectedAlly: target, angle,
    length: data.wallWidth, frontOffset: 22,
    damageReductionForce: data.wallDamageReductionForce,
    towerDamageReductionForce: data.wallTowerDamageReductionForce,
    remainingTurns: data.duration,
  });
  hero.addEffect({ id: `${data.id}-slow`, type: 'move-speed', multiplier: data.selfMoveSpeedMultiplier, remainingTurns: data.duration });
  return true;
}

export function modifyIncomingDamage(game, hero, target, amount, source, context) {
  if (!target || !source || source.team === target.team || hero.hp <= 0 || hero.team !== target.team) return null;
  const wall = hero.effects.find((effect) => effect.type === 'line-barrier' && effect.remainingTurns > 0);
  if (!wall) return null;
  if (target !== hero) {
    if (!context.ranged || !target.stats) return null;
    const segment = wallSegment(hero, wall);
    if (!game.segmentIntersects(source, target, segment.start, segment.end)) return null;
  }
  const reductionMultiplier = game.isArenaTower(source)
    ? (wall.towerDamageReductionForce ?? 0.2)
    : (wall.damageReductionForce ?? 0.4);
  const reduction = hero.effectiveScalingStats.force * reductionMultiplier;
  return { handled: true, target: hero, amount: Math.max(0, amount - reduction), owner: hero };
}

export function onDamageMitigated(game, hero, damage, source) {
  if (!source || damage <= 0 || damage >= hero.maxHp * 0.02) return;
  addEnergy(game, hero, 5);
  const wall = hero.effects.find((effect) => effect.type === 'line-barrier');
  let recipient = wall?.selectedAlly;
  if (!recipient || recipient.hp <= 0 || !game.board.troops.includes(recipient)) {
    recipient = game.board.troops
      .filter((ally) => ally.team === hero.team && ally !== hero && ally.hp > 0 && !ally.burrowed)
      .sort((a, b) => hero.distanceTo(a) - hero.distanceTo(b))[0];
  }
  if (recipient) {
    const minionAttack = Boolean(source.isMinion || source.stats?.isMinion);
    recipient.ac += (minionAttack ? 1 : 5) * game.allyBonusMultiplier(recipient);
  }
}

export default { abilityId, activateAbility, modifyIncomingDamage, onDamageMitigated };
