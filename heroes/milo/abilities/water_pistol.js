import data from '../../../stats/heroes/milo/abilities/milo_water_pistol.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = data.id;
const profile = data;

function nearest(game, milo, team, from, used) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((unit) => unit.hp > 0 && unit.team === team && !unit.burrowed && !unit.isUntargetable && !used.has(unit.id))
    .map((unit) => ({ unit, distance: edgeDistanceBetween(from, unit) }))
    .filter(({ distance }) => distance <= data.ricochetRange)
    .sort((a, b) => a.distance - b.distance || String(a.unit.id).localeCompare(String(b.unit.id)))[0]?.unit || null;
}

function targetsForShot(game, milo, first) {
  const targets = [first];
  const used = new Set([first.id]);
  let from = first;
  for (let bounce = 0; bounce < data.maxRicochets; bounce++) {
    const team = bounce % 2 === 0 ? milo.team : 1 - milo.team;
    const next = nearest(game, milo, team, from, used);
    if (!next) break;
    used.add(next.id);
    targets.push(next);
    from = next;
  }
  return targets;
}

export function basicAttackRangeBonus(game, milo, _target, position = milo) {
  const inPuddle = [...game.board.zones, ...(game.board.visualZones || [])].some((zone) => zone.puddle && zone.team === milo.team &&
    (Number.isFinite(zone.radius)
      ? Math.hypot(position.x - zone.x, position.y - zone.y) <= zone.radius
      : zone.visual?.type === 'oriented-rectangle' && Math.abs((position.x - zone.x) * -Math.sin(zone.angle || 0) + (position.y - zone.y) * Math.cos(zone.angle || 0)) <= zone.width / 2 &&
        Math.abs((position.x - zone.x) * Math.cos(zone.angle || 0) + (position.y - zone.y) * Math.sin(zone.angle || 0)) <= zone.length / 2));
  const river = game.board.river;
  const inRiver = position.x >= river.x && position.x <= river.x + river.w && position.y >= river.y && position.y <= river.y + river.h;
  return inPuddle || inRiver ? data.puddleRangeBonus : 0;
}

export function beforeBasicAttack(game, milo, target) {
  if (milo.stats.id !== data.troop || !target || target.team === milo.team) return null;
  const targets = targetsForShot(game, milo, target);
  const fireSegment = (index, from) => {
    const victim = targets[index];
    if (!victim) return;
    const healing = victim.team === milo.team;
    const scaling = healing ? data.allyHealScaling : profile.scaling;
    const animation = game.startBasicAttackAnimation(milo, victim, {
      ...profile,
      attackStyle: 'ranged',
      damageType: healing ? 'heal' : 'physical',
      projectileSpeed: profile.projectileSpeed,
      projectileColor: profile.projectileColor,
    }, healing);
    animation.from = { x: from.x, y: from.y };
    animation.sourceRadius = from.collisionRadius || from.radius || 0;
    animation.duration = edgeDistanceBetween(from, victim) / profile.projectileSpeed;
    animation.onProjectileImpact = () => {
      if (victim.hp <= 0) return;
      if (healing) game.applyHealing(victim, Math.round(milo.effectiveScalingStats.atk * scaling.atk), milo);
      else game.damageWithAbility({ id: abilityId, damageType: 'physical', scaling }, milo, victim);
      fireSegment(index + 1, victim);
    };
  };
  fireSegment(0, milo);
  return { handled: true, result: true };
}

export default { abilityId, beforeBasicAttack, basicAttackRangeBonus };
