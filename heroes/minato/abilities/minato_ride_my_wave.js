import data from '../../../stats/heroes/minato/abilities/minato_ride_my_wave.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';
export const abilityId = data.id;

function riverContains(game, x, y) {
  const river = game.board.river;
  return x >= river.x && x <= river.x + river.w && y >= 0 && y <= game.board.height;
}
export function getCastCosts(game, _minato, ability) {
  if (ability.id !== abilityId) return;
  return { apCost: game.targetingContinuation?.abilityId === abilityId ? data.recastApCost : data.apCost };
}
export function validateAbility(game, minato, ability, _target, _card, x, y) {
  if (ability.id !== abilityId) return;
  const pending = game.targetingContinuation?.abilityId === abilityId;
  if (!pending) {
    const river = game.board.river;
    const distance = Math.hypot(Math.max(river.x - minato.x, 0, minato.x - river.x - river.w), 0);
    if (distance > data.riverCastRange || !riverContains(game, x, y) || Math.hypot(x - minato.x, y - minato.y) > data.riverCastRange)
      return { valid: false, message: 'Choisis un départ dans la rivière, à portée de Minato.' };
  } else {
    const start = game.targetingContinuation.previewData?.start;
    if (!start || Math.hypot(x - start.x, y - start.y) < 1)
      return { valid: false, message: 'Choisis une direction de propagation.' };
  }
  return { valid: true };
}
export function castAbility(game, minato, ability, context) {
  if (ability.id !== abilityId) return;
  const pending = game.targetingContinuation?.abilityId === abilityId;
  if (!pending) return { handled: true, continueTargeting: true,
    previewData: { start: { x: context.x, y: context.y } }, message: 'Choisis la direction du tsunami.' };
  const start = game.targetingContinuation.previewData.start;
  const angle = Math.atan2(context.y - start.y, context.x - start.x);
  const wave = { id: `${abilityId}-${minato.id}-${game.turns.turnNumber}`, ownerId: minato.id, team: minato.team,
    x: start.x, y: start.y, angle, turnsRemaining: data.durationTurns, hitIds: new Set(), carriedIds: new Set() };
  game.board.minatoWaves ||= [];
  minato.minatoWaveAbilityId = abilityId;
  game.board.minatoWaves.push(wave);
  updateVisual(game, wave);
  return { handled: true };
}
function updateVisual(game, wave) {
  game.board.visualZones = game.board.visualZones.filter((zone) => zone.minatoWaveId !== wave.id);
  game.board.visualZones.push({ x: wave.renderX ?? wave.x, y: wave.renderY ?? wave.y, angle: wave.angle, length: data.waveLength, width: data.waveWidth,
    remainingTurns: wave.turnsRemaining, minatoWaveId: wave.id,
    visual: { type: 'oriented-rectangle', spriteKey: data.waveSpriteKey, trimTransparentBounds: true, opacity: 0.88,
      stroke: '#c9fbff', lineWidth: 2 } });
}
function insideWave(wave, target) {
  const dx = target.x - wave.x, dy = target.y - wave.y;
  const forward = dx * Math.cos(wave.angle) + dy * Math.sin(wave.angle);
  const side = -dx * Math.sin(wave.angle) + dy * Math.cos(wave.angle);
  const radius = collisionRadiusOf(target);
  return Math.abs(forward) <= data.waveLength / 2 + radius && Math.abs(side) <= data.waveWidth / 2 + radius;
}
export function onTurnEnd(game, unit) {
  if (unit.stats.id !== 'minato') return;
  const waves = game.board.minatoWaves || [];
  for (const wave of waves) {
    if (wave.ownerId !== unit.id || wave.turnsRemaining <= 0) continue;
    wave.carriedIds.clear();
    const dx = Math.cos(wave.angle) * data.advanceDistancePerTurn;
    const dy = Math.sin(wave.angle) * data.advanceDistancePerTurn;
    const previousWave = { ...wave };
    wave.x = Math.max(0, Math.min(game.board.width, wave.x + dx));
    wave.y = Math.max(0, Math.min(game.board.height, wave.y + dy));
    wave.renderX = previousWave.x;
    wave.renderY = previousWave.y;
    wave.motion = {
      fromX: previousWave.x, fromY: previousWave.y,
      toX: wave.x, toY: wave.y, elapsed: 0,
      duration: data.advanceAnimationDurationSeconds,
    };
    game.board.attackAnimations.push({
      kind: 'minato-wave-spray', wave, elapsed: 0,
      duration: data.advanceAnimationDurationSeconds,
      waveLength: data.waveLength,
      waveWidth: data.waveWidth,
      dropletsPerSide: data.sprayDropletsPerSide,
    });
    const victims = [...game.board.troops, ...game.board.turrets, ...game.board.towers].filter((target) => target.hp > 0 && !target.burrowed &&
      ['ground', 'hovering'].includes(movementTypeOf(target)) &&
      (insideWave(previousWave, target) || insideWave(wave, target)));
    for (const target of victims) {
      if (target.team !== wave.team && !wave.hitIds.has(target.id)) {
        wave.hitIds.add(target.id);
        game.damageWithAbility({ ...data, id: abilityId, actionInstanceId: `${wave.id}:${target.id}`,
          damageType: 'physical', scaling: data.damageScaling, targeting: 'area',
          buildingDamageMultiplier: data.buildingDamageMultiplier }, unit, target);
        if (!target.stats.isBuilding) {
          const side = (target.x - wave.x) * -Math.sin(wave.angle) + (target.y - wave.y) * Math.cos(wave.angle);
          const pushAngle = wave.angle + (side < 0 ? Math.PI / 4 : -Math.PI / 4);
          const pusher = { x: target.x - Math.cos(pushAngle), y: target.y - Math.sin(pushAngle), facing: pushAngle };
          game.knockbackTarget(pusher, target, data.pushbackDistance);
        }
      }
      if (!target.stats.isBuilding && insideWave(previousWave, target) && !wave.carriedIds.has(target.id)) {
        const destination = { x: target.x + dx, y: target.y + dy };
        if (game.canMoveSegment(target, destination, target)) {
          target.knockbackWaypoints = [...(target.knockbackWaypoints || []), destination];
        }
        wave.carriedIds.add(target.id);
      }
    }
    wave.turnsRemaining -= 1;
    if (wave.turnsRemaining <= 0) {
      game.board.visualZones = game.board.visualZones.filter((zone) => zone.minatoWaveId !== wave.id);
      continue;
    }
    updateVisual(game, wave);
  }
  game.board.minatoWaves = waves.filter((wave) => wave.turnsRemaining > 0);
}
export function onFrameUpdate(game, minato, _moveStep, dt) {
  for (const wave of game.board.minatoWaves || []) {
    if (wave.ownerId !== minato.id || !wave.motion) continue;
    const motion = wave.motion;
    motion.elapsed = Math.min(motion.duration, motion.elapsed + dt);
    const progress = motion.duration > 0 ? motion.elapsed / motion.duration : 1;
    wave.renderX = motion.fromX + (motion.toX - motion.fromX) * progress;
    wave.renderY = motion.fromY + (motion.toY - motion.fromY) * progress;
    const zone = game.board.visualZones.find((candidate) => candidate.minatoWaveId === wave.id);
    if (zone) {
      zone.x = wave.renderX;
      zone.y = wave.renderY;
    }
    if (progress >= 1) {
      wave.renderX = wave.x;
      wave.renderY = wave.y;
      wave.motion = null;
    }
  }
}
export function onPostMovementFrame(game, unit) {
  if (unit.stats.id !== 'minato') return;
  for (const wave of game.board.minatoWaves || []) {
    if (wave.ownerId !== unit.id) continue;
    for (const target of game.board.troops) {
      if (!insideWave(wave, target)) target.effects = target.effects.filter((effect) =>
        !(effect.sourceActionType === abilityId && effect.id.startsWith(`${wave.id}-hoovering-`)));
      if (!insideWave(wave, target) || target.stats?.isBuilding) continue;
      target.addEffect({ id: `${wave.id}-hoovering-${target.id}`, type: 'hoovering',
        remainingTurns: data.hooveringTurns, sourceUnit: unit, sourceActionType: abilityId });
      if (target.team === wave.team) target.addEffect({ id: `${wave.id}-speed-${target.id}`, type: 'move-speed',
        multiplier: data.alliedMovementMultiplier, remainingTurns: data.hooveringTurns,
        sourceUnit: unit, sourceActionType: abilityId, displayLabel: 'Porté par la vague' });
    }
  }
}
export default { abilityId, getCastCosts, validateAbility, castAbility, onTurnEnd, onFrameUpdate, onPostMovementFrame };
