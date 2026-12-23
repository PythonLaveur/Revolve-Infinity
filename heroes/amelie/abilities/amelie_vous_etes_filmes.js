import { scaleDamage } from '../../../combat/units/damage.js';
import { collisionRadiusOf, edgeDistanceBetween } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import data from '../../../stats/heroes/amelie/abilities/amelie_vous_etes_filmes.js';

export const abilityId = data.id;

export function castAbility(game, amelie, ability, context) {
  if (ability.id !== abilityId) return;
  const angle = Math.atan2(context.y - amelie.y, context.x - amelie.x);
  amelie.amelieCameraAngle = angle;
  amelie.focus = null;
  amelie.addEffect({
    id: `${abilityId}-${amelie.id}`, type: 'amelie-camera', category: 'buff',
    displayLabel: 'Vous êtes filmés !', iconUrl: ABILITY_ICON_URLS[abilityId],
    remainingTurns: ability.duration, sourceUnit: amelie, sourceActionType: abilityId,
    cameraAngle: angle, automaticMovementDisabled: true,
    visual: { type: 'camera-sector', radius: ability.range, arcAngle: ability.arcAngle, color: '#cf54e8' },
  });
  amelie.addEffect({
    id: `${abilityId}-disarm-${amelie.id}`, type: 'disarm', remainingTurns: ability.duration,
    sourceUnit: amelie, sourceActionType: abilityId,
  });
  return { handled: true };
}

function targetInCameraSector(amelie, target, angle, ability) {
  if (target.hp <= 0 || target.team === amelie.team || target.burrowed || target.isUntargetable) return false;
  const distance = edgeDistanceBetween(amelie, target);
  if (distance > ability.range) return false;
  const targetAngle = Math.atan2(target.y - amelie.y, target.x - amelie.x);
  const difference = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle));
  const padding = Math.asin(Math.min(1, collisionRadiusOf(target) / Math.max(1, Math.hypot(target.x - amelie.x, target.y - amelie.y))));
  return Math.abs(difference) <= ability.arcAngle * Math.PI / 360 + padding;
}

function applyProof(game, amelie, target, ability) {
  const id = `${abilityId}-proof-${amelie.id}-${target.id}`;
  let proof = target.effects.find((effect) => effect.id === id);
  if (!proof) {
    proof = target.addEffect({
      id, type: 'amelie-proof', category: 'debuff', displayLabel: 'Preuve',
      iconUrl: EFFECT_ICON_URLS.ameliePreuve, stacks: 1, remainingTurns: ability.duration,
      sourceUnit: amelie, sourceActionType: abilityId,
    });
  } else {
    proof.stacks = Math.min(ability.proofRequired, (proof.stacks || 1) + 1);
    proof.remainingTurns = ability.duration;
  }
  if ((proof?.stacks || 0) < ability.proofRequired) return;
  target.effects = target.effects.filter((effect) => effect !== proof);
  target.addEffect({
    id: `${abilityId}-stun-${amelie.id}-${target.id}`, type: 'stun', remainingTurns: ability.proofStunDurationTurns,
    sourceUnit: amelie, sourceActionType: abilityId,
  });
}

function applyImpenetrable(game, amelie, ability) {
  for (const ally of game.board.troops.filter((unit) => unit.team === amelie.team && unit.hp > 0)) {
    ally.addEffect({
      id: `${abilityId}-impenetrable-${amelie.id}-${ally.id}`,
      type: 'amelie-impenetrable', category: 'buff', displayLabel: 'Impénétrable',
      iconUrl: EFFECT_ICON_URLS.amelieImpenetrable,
      penetrationEffectivenessMultiplier: ability.penetrationEffectivenessMultiplier,
      remainingTurns: ability.impenetrableDurationTurns, sourceUnit: amelie, sourceActionType: abilityId,
    });
  }
}

export function onTurnEnd(game, amelie) {
  const camera = amelie.effects.find((effect) => effect.type === 'amelie-camera' && effect.sourceUnit === amelie);
  if (!camera || amelie.hp <= 0) {
    if (!camera) amelie.amelieCameraAngle = null;
    return;
  }
  const ability = game.abilities[abilityId];
  const angle = camera.cameraAngle ?? amelie.amelieCameraAngle ?? 0;
  const targets = [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => targetInCameraSector(amelie, target, angle, ability));
  game.showDamageArea({
    kind: 'arc', x: amelie.x, y: amelie.y, angle, range: ability.range,
    arcAngle: ability.arcAngle, team: amelie.team,
  });
  const rawDamage = scaleDamage(amelie.effectiveScalingStats, ability.snapshotDamageScaling);
  for (const target of targets) {
    game.applyDamage(target, rawDamage, amelie, {
      damageType: 'true', sourceActionType: abilityId,
      actionId: `${abilityId}:${amelie.id}:${game.turns.turnNumber}`,
    });
    applyProof(game, amelie, target, ability);
  }
  applyImpenetrable(game, amelie, ability);
  game.addEvent(`${amelie.stats.name} filmed ${targets.length} target${targets.length === 1 ? '' : 's'}.`, amelie.team);
  if (game.turns.currentTeam === amelie.team) {
    camera.cameraAngle = (angle + ability.rotateDegreesPerAmelieTurn * Math.PI / 180 + Math.PI * 2) % (Math.PI * 2);
    amelie.amelieCameraAngle = camera.cameraAngle;
  }
}

export function onEffectExpired(game, amelie, _target, effect) {
  if (effect.type !== 'amelie-camera' || effect.sourceUnit !== amelie) return;
  for (const target of game.board.troops)
    target.effects = target.effects.filter((active) =>
      active.type !== 'amelie-proof' || active.sourceUnit !== amelie,
    );
  amelie.amelieCameraAngle = null;
}

export default { abilityId, castAbility, onTurnEnd, onEffectExpired };
