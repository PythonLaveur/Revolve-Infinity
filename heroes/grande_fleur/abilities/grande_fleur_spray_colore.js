import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = 'grande_fleur_spray_colore';

function opposingUnits(game, flower) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => target.hp > 0 && target.team !== flower.team && !target.burrowed &&
      !target.isUntargetable && flower.canTarget(target));
}

function inCone(target, zone) {
  const dx = target.x - zone.x;
  const dy = target.y - zone.y;
  const distance = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const difference = Math.atan2(Math.sin(angle - zone.angle), Math.cos(angle - zone.angle));
  return distance <= zone.length + collisionRadiusOf(target) &&
    Math.abs(difference) <= zone.halfAngle + Math.asin(Math.min(1, collisionRadiusOf(target) / Math.max(distance, 1)));
}

function addPoisonStack(flower, target, data) {
  const id = `${abilityId}-poison-${flower.id}`;
  const existing = target.effects.find((effect) => effect.id === id && effect.type === 'grande-fleur-poison');
  if (existing) existing.remainingTurns = data.poisonDurationTurns;
  target.addEffect({
    id,
    type: 'grande-fleur-poison',
    category: 'debuff',
    displayLabel: 'Poison prismatique',
    iconUrl: EFFECT_ICON_URLS.grandeFleurPoison,
    stacks: 1,
    stacking: 'add',
    remainingTurns: data.poisonDurationTurns,
    sourceUnit: flower,
    sourceActionType: abilityId,
  });
  const poison = target.effects.find((effect) => effect.id === id);
  const stacks = poison?.stacks || 1;
  if (stacks >= data.confusionThreshold && !target.effects.some((effect) => effect.id === `${id}-confusion`)) {
    target.addEffect({
      id: `${id}-confusion`,
      type: 'confused',
      category: 'debuff',
      displayLabel: 'Confusion',
      iconUrl: EFFECT_ICON_URLS.grandeFleurConfusion,
      remainingTurns: data.confusionDurationTurns,
      sourceUnit: flower,
      sourceActionType: abilityId,
      confusionOrigin: { x: target.x, y: target.y },
      confusionAngle: target.facing || 0,
      confusionPhase: 0,
    });
  } else {
    const confusion = target.effects.find((effect) => effect.id === `${id}-confusion`);
    if (confusion) confusion.remainingTurns = data.confusionDurationTurns;
  }
}

function resolvePoisonDamage(game, flower, target, data) {
  const poison = target.effects.find((effect) => effect.id === `${abilityId}-poison-${flower.id}`);
  const stacks = poison?.stacks || 0;
  if (!stacks) return;
  game.damageWithAbility({
    ...data,
    id: `${abilityId}-poison-tick`,
    scaling: { apt: data.poisonAptRatio * stacks },
    damageType: 'magic',
    actionInstanceId: `${abilityId}:poison:${flower.id}:${game.turns.turnNumber}`,
  }, flower, target, { damageOverTime: true });
}

export function castAbility(game, flower, data, context) {
  const dx = context.x - flower.x;
  const dy = context.y - flower.y;
  const distance = Math.hypot(dx, dy) || 1;
  const length = Math.min(data.castRange, distance);
  const end = { x: flower.x + dx / distance * length, y: flower.y + dy / distance * length };
  game.board.projectiles.push({
    abilityId,
    caster: flower,
    from: { x: flower.x, y: flower.y },
    targetPoint: end,
    progress: 0,
    customResolution: true,
    speed: data.projectileSpeed,
    angle: Math.atan2(dy, dx),
    visual: { kind: 'pollen-projectile', color: '#ffc0ef', radius: 8 },
  });
  return { handled: true };
}

export function onProjectileFrame(game, flower, projectile, dt) {
  if (projectile.abilityId !== abilityId || !projectile.customResolution) return undefined;
  const distance = Math.hypot(projectile.targetPoint.x - projectile.from.x, projectile.targetPoint.y - projectile.from.y) || 1;
  projectile.progress = Math.min(1, projectile.progress + projectile.speed * dt / distance);
  if (projectile.progress < 1) return true;
  game.board.visualZones.push({
    id: `${abilityId}:zone:${flower.id}:${game.turns.turnNumber}:${flower.prismZoneSequence = (flower.prismZoneSequence || 0) + 1}`,
    owner: flower,
    team: flower.team,
    x: projectile.targetPoint.x,
    y: projectile.targetPoint.y,
    angle: projectile.angle,
    length: game.abilities[abilityId].coneLength,
    halfAngle: game.abilities[abilityId].coneAngle * Math.PI / 360,
    expiresAtTurn: game.turns.turnNumber + game.abilities[abilityId].durationTurns,
    visual: { type: 'grande-fleur-pollen', color: '#ed8df399' },
  });
  game.board.projectiles.splice(game.board.projectiles.indexOf(projectile), 1);
  game.board.impacts.push({
    kind: 'grande-fleur-pollen',
    x: projectile.targetPoint.x,
    y: projectile.targetPoint.y,
    angle: projectile.angle,
    radius: game.abilities[abilityId].coneLength,
    remainingSeconds: 0.75,
    duration: 0.75,
  });
  return true;
}

export function onTurnEnd(game, flower) {
  const turn = game.turns.turnNumber;
  game.board.visualZones = game.board.visualZones.filter((zone) =>
    zone.visual?.type !== 'grande-fleur-pollen' || zone.expiresAtTurn > turn);
  const stackApplications = new Map();
  for (const zone of game.board.visualZones.filter((item) => item.visual?.type === 'grande-fleur-pollen')) {
    if (zone.team !== flower.team || zone.owner !== flower) continue;
    for (const target of opposingUnits(game, flower)) {
      if (!inCone(target, zone)) continue;
      stackApplications.set(target, (stackApplications.get(target) || 0) + 1);
    }
  }
  const data = game.abilities[abilityId];
  for (const [target, count] of stackApplications) {
    for (let index = 0; index < count; index++) addPoisonStack(flower, target, data);
    resolvePoisonDamage(game, flower, target, data);
  }
}

export default { abilityId, castAbility, onProjectileFrame, onTurnEnd };
