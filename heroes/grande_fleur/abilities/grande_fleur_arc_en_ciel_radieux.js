import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = 'grande_fleur_arc_en_ciel_radieux';

function allUnits(game) {
  return [...(game.board.troops || []), ...(game.board.turrets || []), ...(game.board.towers || [])];
}

export function clearRaySlowEffects(game, flower) {
  for (const target of allUnits(game))
    target.effects = target.effects.filter((effect) => effect.sourceUnit !== flower || effect.prismRaySlow !== true);
  for (const target of allUnits(game))
    if (target.prismSecondaryRaySourceId === flower.id) target.prismSecondaryRaySourceId = null;
}

function removeRaySlows(game, flower) {
  clearRaySlowEffects(game, flower);
  flower.prismRayTargetId = null;
  flower.channelledTargetId = null;
  flower.prismSecondaryRayPaths = [];
}

function stopRay(game, flower) {
  removeRaySlows(game, flower);
  if ((flower.energy || 0) > 0) game.consumeEnergy(flower, flower.energy, abilityId);
}

function applySlow(flower, target, energy, data) {
  const multiplier = 1 - Math.min(data.maximumSlow, Math.max(0, energy) * data.slowPerEnergy);
  const id = `grande-fleur-ray-${flower.id}-${target.id}`;
  if (multiplier >= 1) {
    target.effects = target.effects.filter((effect) => effect.id !== id || effect.prismRaySlow !== true);
    if (target.prismSecondaryRaySourceId === flower.id) target.prismSecondaryRaySourceId = null;
    return;
  }
  for (const type of ['move-speed', 'ac-generation']) {
    const existing = target.effects.find((effect) => effect.id === id && effect.type === type);
    if (existing) {
      existing.multiplier = multiplier;
      existing.remainingTurns = data.slowDurationTurns;
      existing.displayLabel = 'Arc-en-ciel Radieux';
      existing.prismRaySlow = true;
      existing.sourceUnit = flower;
      continue;
    }
    target.addEffect({
      id, type, category: 'debuff', displayLabel: 'Arc-en-ciel Radieux',
      multiplier, remainingTurns: data.slowDurationTurns, prismRaySlow: true,
      sourceUnit: flower, sourceActionType: abilityId,
    });
  }
}

function validRayTarget(flower, target) {
  return Boolean(target && target.hp > 0 && target.team !== flower.team && !target.burrowed &&
    !target.isUntargetable && flower.canTarget(target) &&
    edgeDistanceBetween(flower, target) <= flower.attackRangeAgainst(target));
}

export function onBasicAttack(game, flower, target, _damage, _profile, hitTargets = []) {
  if (!target || !hitTargets.includes(target)) return;
  const data = game.abilities[abilityId];
  if (flower.prismRayTargetId && flower.prismRayTargetId !== target.id) stopRay(game, flower);
  flower.prismRayTargetId = target.id;
  flower.channelledTargetId = target.id;
  game.gainEnergy(flower, data.energyPerHit, abilityId);
  if (target.hp <= 0) {
    stopRay(game, flower);
    return;
  }
  applySlow(flower, target, flower.energy, data);
  for (const secondary of game.board.troops.filter((unit) => unit.team !== flower.team && unit.hp > 0 &&
    unit.prismSecondaryRaySourceId === flower.id)) applySlow(flower, secondary, flower.energy, data);
}

export function onTurnEnd(game, flower) {
  const target = allUnits(game).find((unit) => unit.id === flower.prismRayTargetId);
  if (flower.hp <= 0 || flower.focus !== target || !validRayTarget(flower, target) || flower.stunned || flower.charmed ||
    flower.effects.some((effect) => ['silence', 'disarm'].includes(effect.type))) {
    if (flower.prismRayTargetId) stopRay(game, flower);
  } else {
    applySlow(flower, target, flower.energy, game.abilities[abilityId]);
  }
  const currentTurn = game.turns.turnNumber;
  flower.prismLenses = (flower.prismLenses || []).filter((lens) => {
    if (lens.expiresAtTurn > currentTurn) return true;
    const index = game.board.visualZones.indexOf(lens);
    if (index >= 0) game.board.visualZones.splice(index, 1);
    return false;
  });
  const activeLensIds = new Set(flower.prismLenses.map((lens) => lens.id));
  const previousPaths = flower.prismSecondaryRayPaths || [];
  flower.prismSecondaryRayPaths = previousPaths.filter((path) => activeLensIds.has(path.lensId) &&
    allUnits(game).some((unit) => unit.id === path.targetId && unit.hp > 0));
  for (const targetId of new Set(previousPaths.map((path) => path.targetId))) {
    if (flower.prismRayTargetId === targetId || flower.prismSecondaryRayPaths.some((path) => path.targetId === targetId)) continue;
    const target = allUnits(game).find((unit) => unit.id === targetId);
    if (target) target.effects = target.effects.filter((effect) => effect.sourceUnit !== flower || effect.prismRaySlow !== true);
    if (target?.prismSecondaryRaySourceId === flower.id) target.prismSecondaryRaySourceId = null;
  }
}

export function onHostileEffectApplied(game, flower, target, effect) {
  if (target !== flower || !flower.prismRayTargetId) return;
  if (['stun', 'airborne', 'knock-up', 'knockup', 'silence', 'disarm'].includes(effect?.type))
    stopRay(game, flower);
}

export default { abilityId, onBasicAttack, onTurnEnd, onHostileEffectApplied };
