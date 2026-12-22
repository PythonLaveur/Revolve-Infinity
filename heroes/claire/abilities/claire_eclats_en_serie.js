import { aggroAdjustedDistance } from '../../../combat/units/troop.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { GAME_PARAMS } from '../../../stats/constants/index.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';

export const abilityId = 'claire_eclats_en_serie';

function opposingTargets(game, claire) {
  const targets = [...game.board.troops, ...game.board.turrets, ...game.board.towers];
  const dragon = game.neutralDragonTargetFor(claire.team);
  if (dragon) targets.push(dragon);
  return targets.filter((target) => target.hp > 0 && target.team !== claire.team &&
    !target.burrowed && !target.isUntargetable && claire.canTarget(target));
}

function enqueueBalloon(game, claire, data, chain, from, destination, generation, initialTargetId = null) {
  chain.pendingProjectiles += 1;
  game.board.projectiles.push({
    abilityId,
    caster: claire,
    source: claire,
    from: { x: from.x, y: from.y },
    targetPoint: { x: destination.x, y: destination.y },
    progress: 0,
    customResolution: true,
    generation,
    initialTargetId,
    chain,
    visual: {
      kind: 'balloon',
      color: ['#ff9fc6', '#ffc9dc', '#fff0f5'][generation],
      radius: data.projectileVisualRadii[generation],
      highlight: '#ffffff',
    },
  });
}

export function castAbility(game, claire, data, context) {
  const dx = context.x - claire.x;
  const dy = context.y - claire.y;
  const length = Math.hypot(dx, dy) || 1;
  const distance = Math.min(data.range, length);
  const destination = {
    x: claire.x + dx / length * distance,
    y: claire.y + dy / length * distance,
  };
  const chain = {
    actionId: context.actionId,
    sameGenerationHits: new Map(),
    pendingProjectiles: 0,
    pendingVisuals: 0,
    queuedDamage: [],
  };
  enqueueBalloon(game, claire, data, chain, claire, destination, 0);
  return { handled: true };
}

function targetsInExplosion(game, claire, center, radius) {
  return opposingTargets(game, claire)
    .filter((target) => Math.hypot(target.x - center.x, target.y - center.y) <= radius + collisionRadiusOf(target))
    .map((target) => ({ target, x: target.x, y: target.y }));
}

function explode(game, claire, data, projectile, center) {
  projectile.chain.pendingProjectiles = Math.max(0, projectile.chain.pendingProjectiles - 1);
  projectile.chain.pendingVisuals += 1;
  const radius = data.generationRadii[projectile.generation];
  const hitTargets = targetsInExplosion(game, claire, center, radius);
  const alsoHitsAir = hitTargets.some(({ target }) => movementTypeOf(target) === 'air');
  game.showDamageArea({
    x: center.x,
    y: center.y,
    radius,
    team: claire.team,
    visualKey: data.explosionVisualKey,
    visualPresentation: {
      opacity: data.explosionVisualOpacity,
      initialScale: data.explosionInitialScale,
      scaleInDurationSeconds: data.explosionScaleInDurationSeconds,
    },
    abilityId,
    caster: claire,
    chain: projectile.chain,
    followup: projectile.generation < data.generationRadii.length - 1
      ? {
          generation: projectile.generation + 1,
          targetIds: hitTargets
            .filter(({ target }) => !(projectile.generation === 0 && target.id === projectile.initialTargetId))
            .map(({ target }) => target.id),
          chain: projectile.chain,
          center: { x: center.x, y: center.y },
        }
      : null,
  });
  for (const entry of hitTargets) {
    const key = `${projectile.generation}:${entry.target.id}`;
    const previousHits = projectile.chain.sameGenerationHits.get(key) || 0;
    projectile.chain.sameGenerationHits.set(key, previousHits + 1);
    const retention = data.sameGenerationDamageRetention ** previousHits;
    projectile.chain.queuedDamage.push({
      target: entry.target,
      retention,
      alsoHitsAir,
    });
  }
  const index = game.board.projectiles.indexOf(projectile);
  if (index >= 0) game.board.projectiles.splice(index, 1);
}

export function onAreaEffectVisualComplete(game, claire, effect) {
  if (effect.abilityId !== abilityId || !effect.chain) return;
  const chain = effect.chain;
  chain.pendingVisuals = Math.max(0, chain.pendingVisuals - 1);
  const followup = effect.followup;
  if (followup) {
    const candidates = opposingTargets(game, claire)
      .filter((target) => followup.targetIds.includes(target.id))
      .sort((a, b) => aggroAdjustedDistance(claire, a) - aggroAdjustedDistance(claire, b))
      .slice(0, game.abilities[abilityId].followupsPerTarget);
    for (const target of candidates) {
      enqueueBalloon(
        game,
        claire,
        game.abilities[abilityId],
        chain,
        followup.center,
        { x: target.x, y: target.y },
        followup.generation,
      );
    }
  }
  if (chain.pendingProjectiles || chain.pendingVisuals) return;
  const data = game.abilities[abilityId];
  for (const hit of chain.queuedDamage) {
    if (hit.target.hp <= 0) continue;
    game.damageWithAbility({
      ...data,
      actionInstanceId: chain.actionId,
      scaling: { apt: data.scaling.apt * hit.retention },
    }, claire, hit.target, { ranged: true, alsoHitsAir: hit.alsoHitsAir });
  }
  chain.queuedDamage.length = 0;
}

function firstCrossedTarget(game, claire, projectile, previousProgress, nextProgress, from, to, hitRadius) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy || 1;
  return opposingTargets(game, claire)
    .map((target) => {
      const projection = ((target.x - from.x) * dx + (target.y - from.y) * dy) / lengthSquared;
      const px = from.x + dx * projection;
      const py = from.y + dy * projection;
      return { target, projection, distance: Math.hypot(target.x - px, target.y - py) };
    })
    .filter(({ target, projection, distance }) => projection >= previousProgress && projection <= nextProgress &&
      distance <= hitRadius + collisionRadiusOf(target))
    .sort((a, b) => a.projection - b.projection)[0] || null;
}

export function onProjectileFrame(game, claire, projectile, dt) {
  if (projectile.abilityId !== abilityId || !projectile.customResolution) return undefined;
  const data = game.abilities[abilityId];
  const from = projectile.from;
  const to = projectile.targetPoint;
  const distance = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const previousProgress = projectile.progress;
  const speed = data.projectileSpeedByGeneration?.[projectile.generation] ||
    GAME_PARAMS.combat.projectileAnimationSpeedUnitsPerSecond;
  const nextProgress = Math.min(1, previousProgress + speed * dt / distance);
  const hit = firstCrossedTarget(game, claire, projectile, previousProgress, nextProgress, from, to, data.projectileHitRadius);
  if (hit) {
    projectile.initialTargetId = hit.target.id;
    explode(game, claire, data, projectile, {
      x: from.x + (to.x - from.x) * hit.projection,
      y: from.y + (to.y - from.y) * hit.projection,
    });
    return true;
  }
  projectile.progress = nextProgress;
  if (nextProgress >= 1) explode(game, claire, data, projectile, to);
  return true;
}

export default { abilityId, castAbility, onProjectileFrame, onAreaEffectVisualComplete };
