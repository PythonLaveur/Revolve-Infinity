import { applyResistance, scaleDamage } from '../../../combat/units/damage.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { HERO_STATS } from '../../../stats/heroes/grande_fleur/index.js';

export const abilityId = 'grande_fleur_refraction';

function segmentIntersection(startA, endA, startB, endB) {
  const rx = endA.x - startA.x;
  const ry = endA.y - startA.y;
  const sx = endB.x - startB.x;
  const sy = endB.y - startB.y;
  const denominator = rx * sy - ry * sx;
  if (Math.abs(denominator) < 1e-8) return null;
  const qx = startB.x - startA.x;
  const qy = startB.y - startA.y;
  const t = (qx * sy - qy * sx) / denominator;
  const u = (qx * ry - qy * rx) / denominator;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: startA.x + rx * t, y: startA.y + ry * t };
}

function rayTargets(game, flower, primary, center, angle, maxDistance, sectorDegrees) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => target.hp > 0 && target.team !== flower.team && target !== primary &&
      !target.burrowed && !target.isUntargetable && flower.canTarget(target))
    .map((target) => {
      const dx = target.x - center.x;
      const dy = target.y - center.y;
      const distance = Math.hypot(dx, dy);
      const delta = Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle));
      return { target, distance, delta: Math.abs(delta) };
    })
    .filter(({ target, distance, delta }) => distance <= maxDistance + collisionRadiusOf(target) &&
      delta <= sectorDegrees * Math.PI / 180 + Math.asin(Math.min(1, collisionRadiusOf(target) / Math.max(1, distance))))
    .sort((a, b) => a.delta - b.delta || a.distance - b.distance);
}

function firstRayTarget(game, flower, primary, origin, angle, maxDistance) {
  const directionX = Math.cos(angle);
  const directionY = Math.sin(angle);
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => target.hp > 0 && target.team !== flower.team && target !== primary &&
      !target.burrowed && !target.isUntargetable && flower.canTarget(target))
    .map((target) => {
      const dx = target.x - origin.x;
      const dy = target.y - origin.y;
      const along = dx * directionX + dy * directionY;
      const across = Math.abs(dx * directionY - dy * directionX);
      return { target, along, across, radius: collisionRadiusOf(target) };
    })
    .filter(({ along, across, radius }) => along > 0 && along <= maxDistance + radius && across <= radius)
    .sort((a, b) => a.along - b.along)[0]?.target || null;
}

function refractProjectile(game, flower, attacker, target, profile, resolution, sourceActionType) {
  if (!flower.prismLenses?.length || attacker.team !== flower.team || !resolution?.from || !target || target.hp <= 0) return;
  resolution.refractedLensIds ||= new Set();
  const principalAngle = Math.atan2(target.y - resolution.from.y, target.x - resolution.from.x);
  const rawProjectile = Number(resolution.raw) || 0;
  for (const lens of flower.prismLenses) {
    if (resolution.refractedLensIds.has(lens.id)) continue;
    const perpendicular = lens.angle + Math.PI / 2;
    const halfLength = lens.width / 2;
    const lensStart = { x: lens.x - Math.cos(perpendicular) * halfLength, y: lens.y - Math.sin(perpendicular) * halfLength };
    const lensEnd = { x: lens.x + Math.cos(perpendicular) * halfLength, y: lens.y + Math.sin(perpendicular) * halfLength };
    const crossing = segmentIntersection(resolution.from, target, lensStart, lensEnd);
    if (!crossing) continue;
    resolution.refractedLensIds.add(lens.id);
    const traveled = Math.hypot(crossing.x - resolution.from.x, crossing.y - resolution.from.y);
    const remainingRange = Math.max(0, Number(resolution.maxRange) - traveled) ||
      Math.hypot(target.x - crossing.x, target.y - crossing.y);
    const secondaries = attacker === flower
      ? rayTargets(game, flower, target, crossing, principalAngle, remainingRange, lens.sectorDegrees)
        .slice(0, lens.maxSecondaryTargets).map(({ target: secondary }) => ({ target: secondary, angle: principalAngle }))
      : [10, -10].map((degrees) => {
        const angle = principalAngle + degrees * Math.PI / 180;
        return { target: firstRayTarget(game, flower, target, crossing, angle, remainingRange), angle };
      }).filter(({ target: secondary }) => secondary);
    for (const { target: secondary, angle: secondaryAngle } of secondaries) {
      const damageType = profile.damageType || resolution.damageType || 'physical';
      const resistance = damageType === 'magic' ? secondary.magicResist : secondary.armor;
      const penetration = damageType === 'magic' ? resolution.magicPenetration : resolution.armorPenetration;
      const percentPen = damageType === 'magic' ? resolution.magicPenPercent : resolution.armorPenPercent;
      const damage = Math.round(applyResistance(rawProjectile * lens.secondaryDamageFraction,
        resistance ?? secondary.stats?.[damageType === 'magic' ? 'magicResist' : 'armor'] ?? 0, damageType, penetration, percentPen));
      game.applyDamage(secondary, damage, flower, {
        damageType, ranged: true, sourceActionType,
        actionId: resolution.actionId, alsoHitsAir: false,
      });
      if (attacker === flower) {
        const ray = game.abilities.grande_fleur_arc_en_ciel_radieux;
        const multiplier = 1 - Math.min(ray.maximumSlow, Math.max(0, flower.energy || 0) * ray.slowPerEnergy);
        if (multiplier >= 1) {
          secondary.effects = secondary.effects.filter((effect) => effect.sourceUnit !== flower || effect.prismRaySlow !== true);
          if (secondary.prismSecondaryRaySourceId === flower.id) secondary.prismSecondaryRaySourceId = null;
        } else {
          secondary.prismSecondaryRaySourceId = flower.id;
        for (const type of ['move-speed', 'ac-generation']) {
          const id = `grande-fleur-ray-${flower.id}-${secondary.id}`;
          const existing = secondary.effects.find((effect) => effect.id === id && effect.type === type);
          if (existing) Object.assign(existing, { multiplier, remainingTurns: ray.slowDurationTurns, prismRaySlow: true, sourceUnit: flower });
          else secondary.addEffect({ id, type, category: 'debuff', displayLabel: 'Arc-en-ciel Radieux', multiplier,
            remainingTurns: ray.slowDurationTurns, prismRaySlow: true, sourceUnit: flower,
            sourceActionType: 'grande_fleur_arc_en_ciel_radieux' });
        }
        }
        flower.prismSecondaryRayPaths ||= [];
        flower.prismSecondaryRayPaths = flower.prismSecondaryRayPaths.filter((path) => path.targetId !== secondary.id);
        flower.prismSecondaryRayPaths.push({ lensId: lens.id, targetId: secondary.id, start: crossing });
      }
      const visualEnd = attacker === flower
        ? { x: secondary.x, y: secondary.y }
        : { x: crossing.x + Math.cos(secondaryAngle) * Math.min(remainingRange, Math.hypot(secondary.x - crossing.x, secondary.y - crossing.y)),
          y: crossing.y + Math.sin(secondaryAngle) * Math.min(remainingRange, Math.hypot(secondary.x - crossing.x, secondary.y - crossing.y)) };
      game.board.visualZones.push({
        team: flower.team,
        start: crossing,
        end: visualEnd,
        remainingSeconds: 0.45,
        visual: { type: 'prismatic-beam', color: HERO_STATS.color, secondary: true },
      });
    }
  }
}

export function onBasicAttackProjectileHitGlobal(game, flower, attacker, target, _dealt, profile, resolution) {
  refractProjectile(game, flower, attacker, target, profile, resolution, 'basic-attack');
}

export function onAbilityProjectileHitGlobal(game, flower, attacker, target, dealt, data, projectile) {
  const raw = Math.round((Number(data.damage) || 0) + scaleDamage(attacker.effectiveScalingStats, data.scaling || {}) +
    (target.maxHp || 0) * (Number(data.damageFraction || 0) + Number(data.targetMaxHpFraction || 0)));
  refractProjectile(game, flower, attacker, target, data, {
    from: projectile.from,
    raw: raw || dealt,
    damageType: data.damageType || 'physical',
    armorPenetration: attacker.flatArmorPen,
    magicPenetration: attacker.flatMagicPen,
    armorPenPercent: attacker.armorPenPercent,
    magicPenPercent: attacker.magicPenPercent,
    actionId: data.actionInstanceId || data.id,
    maxRange: projectile.maxRange,
  }, data.id);
}

export function getCastCosts(_game, flower, data) {
  return flower.pendingPrismLens ? { apCost: data.apCost, acCost: data.acCost } : { apCost: 0, acCost: 0 };
}

export function validateAbility(_game, flower, data, _target, _card, x, y) {
  if (flower.pendingPrismLens) return { valid: true };
  const distance = Math.hypot(x - flower.x, y - flower.y);
  return distance <= data.lensPlacementRange
    ? { valid: true }
    : { valid: false, message: `Place le centre de la lentille à moins de ${data.lensPlacementRange} unités.` };
}

export function castAbility(game, flower, data, context) {
  if (!flower.pendingPrismLens) {
    flower.pendingPrismLens = { x: context.x, y: context.y };
    return {
      handled: true,
      keepCard: true,
      continueTargeting: true,
      previewData: { start: flower.pendingPrismLens },
      message: 'Clique une seconde fois pour orienter la lentille.',
    };
  }
  const center = flower.pendingPrismLens;
  const lens = {
    id: `${abilityId}:lens:${flower.id}:${game.turns.turnNumber}:${flower.prismLensSequence = (flower.prismLensSequence || 0) + 1}`,
    x: center.x,
    y: center.y,
    angle: Math.atan2(context.y - center.y, context.x - center.x),
    width: data.lensWidth,
    thickness: data.lensThickness,
    sectorDegrees: data.lensSectorDegrees,
    secondaryDamageFraction: data.lensSecondaryDamageFraction,
    maxSecondaryTargets: data.lensSecondaryTargets,
    expiresAtTurn: game.turns.turnNumber + data.lensDurationTurns,
    team: flower.team,
    owner: flower,
    visual: { type: 'prism-lens', spriteKey: 'grandeFleurLens', width: data.lensWidth, thickness: data.lensThickness },
  };
  flower.prismLenses ||= [];
  flower.prismLenses.push(lens);
  game.board.visualZones.push(lens);
  flower.pendingPrismLens = null;
  game.addEvent(`${flower.stats.name} déploie une lentille prismatique.`, flower.team);
  return { handled: true };
}

export function cancelAbilityTargeting(_game, flower) {
  flower.pendingPrismLens = null;
}

export default {
  abilityId, onBasicAttackProjectileHitGlobal, onAbilityProjectileHitGlobal,
  getCastCosts, validateAbility, castAbility, cancelAbilityTargeting,
};
