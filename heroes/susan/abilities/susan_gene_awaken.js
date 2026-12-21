import { HERO_STATS } from '../../../stats/heroes/susan/index.js';

export const abilityId = 'susan_gene_awaken';

export function validateAbility(_game, susan) {
  if (susan.effects.some((effect) => effect.type === 'susan-gene-awaken'))
    return { valid: false, message: 'Susan is already transformed.' };
  return { valid: true };
}

export function castAbility(game, susan, data) {
  const existing = susan.effects.find((effect) => effect.type === 'susan-gene-awaken');
  if (existing) return { handled: true };
  const originalSize = susan.size;
  susan.size *= data.sizeMultiplier;
  susan.addEffect({
    id: `${data.id}-${susan.id}`,
    type: 'susan-gene-awaken',
    category: 'buff',
    displayLabel: 'Éveil génique',
    remainingTurns: data.duration,
    origamiCount: data.origamiCount,
    statModifiers: { force: data.forceMultiplier, energyDefenseMultiplier: data.energyDefenseMultiplier },
    originalSize,
    sourceUnit: susan,
    sourceActionType: data.id,
  });
  game.addEvent(`${susan.stats.name} enters her giant form.`, susan.team);
  return { handled: true };
}

function origamiTarget(game, susan, data) {
  return game.targetsFor(susan)
    .filter((target) => target.team !== susan.team && target.hp > 0 && !target.burrowed && !target.isUntargetable &&
      susan.canTarget(target) && susan.distanceToEdge(target) <= data.origamiRange && susan.distanceToEdge(target) <= susan.sightRange)
    .sort((a, b) => susan.distanceToEdge(a) - susan.distanceToEdge(b))[0] || null;
}

export function onTurnEnd(game, susan) {
  if (!susan.effects.some((effect) => effect.type === 'susan-gene-awaken') || game.activePlayer().team !== susan.team) return;
  const data = game.abilities[abilityId];
  const target = origamiTarget(game, susan, data);
  if (!target) return;
  for (let index = 0; index < data.origamiCount; index++) {
    const angle = Date.now() / (HERO_STATS.origamiOrbitPeriodSeconds * 1000) + index * Math.PI * 2 / data.origamiCount;
    game.board.attackAnimations.push({
      kind: 'origami-projectile',
      attacker: susan,
      target,
      from: {
        x: susan.x + Math.cos(angle) * susan.collisionRadius * HERO_STATS.origamiOrbitVerticalRatio,
        y: susan.y + Math.sin(angle) * susan.collisionRadius * HERO_STATS.origamiOrbitVerticalRatio,
      },
      damageType: 'magic',
      elapsed: 0,
      duration: data.origamiProjectileDuration + index * data.origamiStaggerSeconds,
    });
  }
  game.damageWithAbility(data, susan, target);
  if (target.hp > 0 && target.addEffect) {
    const id = `${data.id}-slow-${susan.id}`;
    const existingSlow = target.effects.find((effect) => effect.id === id);
    if (existingSlow) existingSlow.remainingTurns = data.slowDuration;
    target.addEffect({
      id,
      type: 'move-speed',
      modifierKey: `${data.id}-${susan.id}`,
      multiplier: data.slowMultiplier,
      remainingTurns: data.slowDuration,
      refreshOnly: true,
      isNegative: true,
      sourceUnit: susan,
      sourceActionType: data.id,
    });
  }
}

export function onEffectExpired(_game, susan, _target, effect) {
  if (effect.type === 'susan-gene-awaken') susan.size = effect.originalSize || HERO_STATS.size;
}

export default { abilityId, validateAbility, castAbility, onTurnEnd, onEffectExpired };
