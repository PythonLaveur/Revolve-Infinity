import { PASSIVE_STATS } from '../../../stats/heroes/alice/index.js';
import judgmentData from '../../../stats/heroes/alice/abilities/alice_judgment.js';
import { HERO_STATS } from '../../../stats/heroes/alice/index.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { EffectSystem } from '../../../combat/effects/system.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { scaleDamage } from '../../../combat/units/damage.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';

export const abilityId = judgmentData.id;

function enemies(game, alice) {
  return [...game.board.troops, ...game.board.turrets, ...game.board.towers]
    .filter((target) => target.hp > 0 && target.team !== alice.team && !target.burrowed && !target.isUntargetable);
}

function inZone(target, zone) {
  return Math.hypot(target.x - zone.x, target.y - zone.y) <= zone.radius + collisionRadiusOf(target);
}

function removeZone(game, alice) {
  const zone = alice.judgmentZone;
  if (!zone) return;
  for (const target of zone.affectedTargets.values())
    EffectSystem.remove(target, (effect) => effect.id === zone.effectId);
  game.board.visualZones = (game.board.visualZones || []).filter((visualZone) => visualZone.id !== zone.visualZoneId);
  alice.judgmentZone = null;
}

function applyZoneDefense(alice, zone, target, refresh = false) {
  const apt = scaleDamage(alice.effectiveScalingStats, judgmentData.zoneArmorReductionScaling);
  const armorReduction = apt + alice.flatArmorPen * judgmentData.zoneArmorPenetrationFraction;
  const magicReduction = apt + alice.flatMagicPen * judgmentData.zoneMagicPenetrationFraction;
  target.addEffect({
    id: zone.effectId,
    type: 'defense',
    category: 'debuff',
    displayLabel: 'Jugement de l’Aube',
    iconUrl: ABILITY_ICON_URLS[abilityId],
    armor: -armorReduction,
    magicResist: -magicReduction,
    remainingTurns: 2,
    refreshOnly: refresh,
    sourceUnit: alice,
    sourceActionType: abilityId,
  });
  zone.affectedTargets.set(target.id, target);
}

export function castAbility(game, alice, _data, context) {
  removeZone(game, alice);
  const visualZoneId = `${abilityId}-visual-${alice.id}`;
  alice.judgmentZone = {
    abilityId,
    visualZoneId,
    x: context.x,
    y: context.y,
    radius: judgmentData.radius,
    remainingOwnerTurns: judgmentData.duration,
    insideIds: new Set(),
    knockedBeforeOwnerExit: new Set(),
    ownerExited: false,
    affectedTargets: new Map(),
    effectId: `${abilityId}-defense-${alice.id}`,
  };
  game.board.visualZones ||= [];
  game.board.visualZones.push({
    id: visualZoneId,
    x: context.x,
    y: context.y,
    radius: judgmentData.radius,
    visual: { spriteKey: 'aliceJudgmentArena', opacity: 0.94, stroke: '#e8c5ff' },
  });
  // The chosen H.A.I. target stays fixed for the full zone lifetime.
  game.addEvent(`${alice.stats.name} invoque les chevaliers de l’Aube.`, alice.team);
  return { handled: true };
}

function updateZoneMembership(game, alice) {
  const zone = alice.judgmentZone;
  if (!zone) return;
  const ownerInside = Math.hypot(alice.x - zone.x, alice.y - zone.y) <= zone.radius + alice.collisionRadius;
  if (!ownerInside) zone.ownerExited = true;
  const currentTargets = enemies(game, alice).filter((target) => inZone(target, zone));
  const currentIds = new Set(currentTargets.map((target) => target.id));
  for (const id of zone.insideIds) {
    if (currentIds.has(id)) continue;
    const target = zone.affectedTargets.get(id);
    if (target) {
      const alwaysKnock = target.id === alice.hatedTargetId;
      if (alwaysKnock || (!zone.ownerExited && !zone.knockedBeforeOwnerExit.has(id))) {
        game.knockbackTarget({ x: zone.x, y: zone.y }, target, judgmentData.exitKnockbackForce);
        if (!alwaysKnock) zone.knockedBeforeOwnerExit.add(id);
      }
      EffectSystem.remove(target, (effect) => effect.id === zone.effectId);
      zone.affectedTargets.delete(id);
    }
  }
  for (const target of currentTargets) {
    if (!zone.insideIds.has(target.id)) applyZoneDefense(alice, zone, target);
    else if (!target.effects.some((effect) => effect.id === zone.effectId)) applyZoneDefense(alice, zone, target);
    else if (target.effects.find((effect) => effect.id === zone.effectId)?.remainingTurns <= 1)
      applyZoneDefense(alice, zone, target, true);
  }
  zone.insideIds = currentIds;
}

export function onPostMovementFrame(game, alice) {
  updateZoneMembership(game, alice);
}

function strikeZone(game, alice, zone) {
  const present = enemies(game, alice).filter((target) => inZone(target, zone));
  if (!present.length) return;
  const priorityDistance = (target) => {
    const distance = Math.hypot(target.x - zone.x, target.y - zone.y);
    const aggro = Number(target.aggro ?? target.stats?.aggro ?? 1);
    const priority = target.id === alice.hatedTargetId
      ? PASSIVE_STATS.hatedTargetPriorityMultiplier
      : 1;
    return distance / Math.max(0.01, aggro * priority);
  };
  present.sort((a, b) => priorityDistance(a) - priorityDistance(b));
  const center = present[0];
  const victims = present.filter((target) =>
    Math.hypot(target.x - center.x, target.y - center.y) <= judgmentData.strikeRadius + collisionRadiusOf(target));
  const alsoHitsAir = victims.some((target) => movementTypeOf(target) === 'air');
  game.showDamageArea({
    x: center.x,
    y: center.y,
    radius: judgmentData.strikeRadius,
    team: alice.team,
    kind: 'alice-lightning',
    visualKey: judgmentData.lightningVisualKey,
    visualWidth: judgmentData.lightningVisualWidth,
    visualHeight: judgmentData.lightningVisualHeight,
  });
  for (const target of victims) {
    game.damageWithAbility({
      ...judgmentData,
      actionInstanceId: `${abilityId}:strike:${game.turns.turnNumber}:${alice.id}`,
      scaling: judgmentData.strikeDamageScaling,
    }, alice, target, { ranged: true, alsoHitsAir });
    if (target.hp <= 0) continue;
    target.addEffect({
      id: `${abilityId}-sight-${alice.id}`, type: 'sight-range',
      multiplier: judgmentData.sightRangeMultiplier,
      remainingTurns: judgmentData.sightReductionDuration,
      iconUrl: ABILITY_ICON_URLS[abilityId],
      sourceUnit: alice, sourceActionType: abilityId,
    });
    if (target.id === alice.hatedTargetId)
      target.addEffect({
        id: `${abilityId}-hate-slow-${alice.id}`, type: 'move-speed',
        multiplier: judgmentData.hatedTargetMoveSpeedMultiplier,
        remainingTurns: judgmentData.sightReductionDuration,
        iconUrl: ABILITY_ICON_URLS[abilityId],
        isNegative: true, sourceUnit: alice, sourceActionType: abilityId,
      });
  }
}

export function onTurnEnd(game, alice) {
  const zone = alice.judgmentZone;
  if (!zone || game.turns.currentTeam !== alice.team) return;
  strikeZone(game, alice, zone);
  zone.remainingOwnerTurns -= 1;
  if (zone.remainingOwnerTurns <= 0) removeZone(game, alice);
}

export default { abilityId, castAbility, onPostMovementFrame, onTurnEnd };
