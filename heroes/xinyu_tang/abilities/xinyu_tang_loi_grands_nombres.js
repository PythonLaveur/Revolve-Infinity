import data from '../../../stats/heroes/xinyu_tang/abilities/xinyu_tang_loi_grands_nombres.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';
import { GAME_PARAMS } from '../../../stats/constants/index.js';

export const abilityId = data.id;

function enemies(game, xinyu) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => target.hp > 0 && target.team !== xinyu.team &&
      !target.stats?.isNeutralMonster && !target.burrowed && !target.isUntargetable && xinyu.canTarget(target));
}

function randomSeed() {
  return (Math.random() * 0x7fffffff) | 0 || 1;
}

function randomUnit(projectile) {
  let value = projectile.randomSeed | 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  projectile.randomSeed = value || 1;
  return (projectile.randomSeed >>> 0) / 0x100000000;
}

function normalSample(projectile) {
  const first = Math.max(Number.EPSILON, randomUnit(projectile));
  const second = randomUnit(projectile);
  return Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
}

function removeProjectile(game, projectile) {
  const index = game.board.projectiles.indexOf(projectile);
  if (index >= 0) game.board.projectiles.splice(index, 1);
}

function beginVisualStep(projectile, end) {
  const start = {
    x: Number.isFinite(projectile.renderX) ? projectile.renderX : projectile.x,
    y: Number.isFinite(projectile.renderY) ? projectile.renderY : projectile.y,
  };
  projectile.visualFrom = start;
  projectile.visualTo = { x: end.x, y: end.y };
  projectile.visualProgress = 0;
  projectile.renderX = start.x;
  projectile.renderY = start.y;
  projectile.heading = Math.atan2(end.y - start.y, end.x - start.x);
}

function resolveImpact(game, xinyu, projectile) {
  const target = projectile.pendingImpact;
  if (!target || target.hp <= 0 || target.burrowed) return;
  const alsoHitsAir = movementTypeOf(target) === 'air';
  game.damageWithAbility({ ...data, actionInstanceId: `${projectile.id}:hit`,
    damageType: 'magic', scaling: data.projectileDamageScaling }, xinyu, target,
  { ranged: true, alsoHitsAir });
  game.board.impacts.push({ kind: 'strike', x: target.x, y: target.y, radius: 8,
    duration: 0.75, remainingSeconds: 0.75 });
}

function segmentHitDistance(target, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length <= 0) return null;
  const along = ((target.x - start.x) * dx + (target.y - start.y) * dy) / length;
  const perpendicular = Math.abs((target.x - start.x) * dy - (target.y - start.y) * dx) / length;
  const radius = data.projectileHitRadius + collisionRadiusOf(target);
  if (along < -radius || along > length + radius || perpendicular > radius) return null;
  return Math.max(0, along - Math.sqrt(Math.max(0, radius * radius - perpendicular * perpendicular)));
}

function spawn(game, xinyu, index, rotation) {
  const heading = rotation + Math.PI * 2 * index / data.projectileCount;
  const seed = randomSeed();
  game.board.projectiles.push({
    id: `${abilityId}:${xinyu.id}:${xinyu.combatActionSequence}:${index}`,
    abilityId,
    caster: xinyu,
    source: xinyu,
    x: xinyu.x + Math.cos(heading) * data.projectileSpawnRadius,
    y: xinyu.y + Math.sin(heading) * data.projectileSpawnRadius,
    heading,
    randomSeed: seed,
    turnsRemaining: data.projectileLifetimeTurns,
    turnsAlive: 0,
    persistsAcrossTurns: true,
    isBrownianMathMissile: true,
    visual: {
      kind: 'persistent-projectile',
      spriteKey: data.projectileSpriteKey,
      length: data.projectileVisualLength,
      width: data.projectileVisualWidth,
    },
  });
}

export function castAbility(game, xinyu, ability) {
  if (ability.id !== abilityId) return null;
  const rotation = Math.random() * Math.PI * 2;
  for (let index = 0; index < data.projectileCount; index++) spawn(game, xinyu, index, rotation);
  return { handled: true };
}

function nextPosition(game, xinyu, projectile, targets) {
  const stepX = normalSample(projectile) * data.brownianStepStandardDeviation;
  const stepY = normalSample(projectile) * data.brownianStepStandardDeviation;
  let dx = stepX;
  let dy = stepY;

  const slowedTargets = targets.filter((target) => target.effects?.some((effect) =>
    effect.sourceActionType === 'xinyu_tang_hypothese_normalite' && effect.multiplier < 1));
  const seekingChance = Math.min(1, data.targetSeekingChance +
    (slowedTargets.length ? data.slowTargetSeekingBonus : 0));
  if (targets.length && randomUnit(projectile) < seekingChance) {
    const seekingTargets = slowedTargets.length ? slowedTargets : targets;
    const target = seekingTargets[Math.floor(randomUnit(projectile) * seekingTargets.length)];
    const toTargetX = target.x - projectile.x;
    const toTargetY = target.y - projectile.y;
    const distance = Math.hypot(toTargetX, toTargetY) || 1;
    dx += toTargetX / distance * data.targetSeekingStrength * data.projectileMovementPerTurn;
    dy += toTargetY / distance * data.targetSeekingStrength * data.projectileMovementPerTurn;
  }

  const length = Math.hypot(dx, dy);
  if (length > data.projectileMovementPerTurn) {
    dx *= data.projectileMovementPerTurn / length;
    dy *= data.projectileMovementPerTurn / length;
  }
  return {
    x: Math.max(0, Math.min(game.board.width, projectile.x + dx)),
    y: Math.max(0, Math.min(game.board.height, projectile.y + dy)),
  };
}

export function onTurnStart(game, xinyu) {
  for (const projectile of [...game.board.projectiles]) {
    if (projectile.abilityId !== abilityId || projectile.caster !== xinyu) continue;
    if (projectile.turnsRemaining <= 0) {
      removeProjectile(game, projectile);
      continue;
    }
    const targets = enemies(game, xinyu);
    const start = { x: projectile.x, y: projectile.y };
    const end = nextPosition(game, xinyu, projectile, targets);
    const hit = targets
      .map((target) => ({ target, distance: segmentHitDistance(target, start, end) }))
      .filter(({ distance }) => distance !== null)
      .sort((a, b) => a.distance - b.distance)[0];
    if (hit) {
      const directionX = end.x - start.x;
      const directionY = end.y - start.y;
      const length = Math.hypot(directionX, directionY) || 1;
      const contactDistance = Math.max(0, hit.distance);
      const impact = {
        x: start.x + directionX / length * contactDistance,
        y: start.y + directionY / length * contactDistance,
      };
      beginVisualStep(projectile, impact);
      projectile.x = impact.x;
      projectile.y = impact.y;
      projectile.pendingImpact = hit.target;
      projectile.persistsAcrossTurns = false;
      projectile.turnsAlive += 1;
      projectile.turnsRemaining -= 1;
      continue;
    }
    beginVisualStep(projectile, end);
    projectile.x = end.x;
    projectile.y = end.y;
    projectile.turnsAlive += 1;
    projectile.turnsRemaining -= 1;
    if (projectile.turnsRemaining <= 0) removeProjectile(game, projectile);
  }
}

// The shared frame resolver owns ordinary projectiles. These missiles advance
// once per game turn instead, so consume their frame hook without moving them.
export function onProjectileFrame(game, xinyu, projectile, dt = 0) {
  if (projectile.abilityId === abilityId && projectile.isBrownianMathMissile) {
    const from = projectile.visualFrom;
    const to = projectile.visualTo;
    if (from && to && projectile.visualProgress < 1) {
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const step = distance > 0 ? GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond * Math.max(0, dt) / distance : 1;
      projectile.visualProgress = Math.min(1, projectile.visualProgress + step);
      const progress = projectile.visualProgress;
      projectile.renderX = from.x + (to.x - from.x) * progress;
      projectile.renderY = from.y + (to.y - from.y) * progress;
      if (distance > 0) projectile.heading = Math.atan2(to.y - from.y, to.x - from.x);
      if (progress >= 1 && projectile.pendingImpact) {
        resolveImpact(game, xinyu, projectile);
        removeProjectile(game, projectile);
      }
    }
    return true;
  }
  return undefined;
}

export default { abilityId, castAbility, onTurnStart, onProjectileFrame };
