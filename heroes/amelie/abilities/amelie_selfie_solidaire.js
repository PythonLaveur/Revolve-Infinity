import data from '../../../stats/heroes/amelie/abilities/amelie_selfie_solidaire.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

function participantGroups(game, amelie, card) {
  const excludedIds = new Set([amelie.id, card.amelieShieldTargetId]);
  const groups = new Map();
  for (const unit of game.players[amelie.team].units) {
    if (unit.hp <= 0 || !game.stats[unit.stats?.id] || excludedIds.has(unit.id)) continue;
    const key = unit.squadId ? `squad:${unit.squadId}` : `hero:${unit.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(unit);
  }
  return [...groups].map(([value, units]) => ({
    value,
    units,
    label: units.length > 1 ? `${units[0].stats.name} squad (${units.length})` : units[0].stats.name,
  }));
}

function moveAllyTowardAmelie(game, amelie, ally, force) {
  const dx = amelie.x - ally.x;
  const dy = amelie.y - ally.y;
  const distance = Math.hypot(dx, dy) || 1;
  const gap = Math.max(0, distance - amelie.collisionRadius - ally.collisionRadius);
  const travel = Math.min(gap, force / Math.max(0.1, ally.stats.mass || 1));
  const destination = {
    x: ally.x + dx / distance * travel,
    y: ally.y + dy / distance * travel,
  };
  if (travel > 0 && game.canMoveSegment(ally, destination, ally)) {
    ally.knockbackWaypoints = [destination];
    ally.facing = Math.atan2(dy, dx);
  }
  if (travel + 1e-4 < gap) {
    const path = game.findPath(amelie, ally);
    if (path.length > 1) {
      amelie.waypoints = path.slice(1);
      amelie.dashingTo = ally;
      amelie.ignoreUnitCollisions = true;
      amelie.resolveUnitCollisionsOnStop = true;
      amelie.facing = Math.atan2(ally.y - amelie.y, ally.x - amelie.x);
    }
  }
}

export function getCastCosts(_game, amelie, _ability, target, card) {
  if (card?.amelieParticipationToken && target?.abilityChoice)
    return { apCost: data.participantApCost, acCost: 0 };
  return null;
}

export function validateAbility(game, amelie, _ability, target, card) {
  if (card?.amelieParticipationToken && target?.abilityChoice) {
    const group = participantGroups(game, amelie, card).find((entry) => entry.value === target.abilityChoice);
    if (!group || group.units.some((unit) => unit.ac < data.participantAcCost))
      return { valid: false, message: 'That hero group cannot participate right now.' };
    return { valid: true };
  }
  if (!target || target === amelie || !game.stats[target.stats?.id])
    return { valid: false, message: 'Select another allied hero.' };
  return { valid: true };
}

function sacrifice(game, unit, fraction) {
  const amount = unit.maxHp * fraction;
  game.applyDamage(unit, amount, unit, {
    damageType: 'true', skipPsychologicalConversion: true, sourceActionType: abilityId,
  });
  return amount;
}

export function castAbility(game, amelie, _ability, context) {
  const { card, target } = context;
  if (card.amelieParticipationToken && target?.abilityChoice) {
    const group = participantGroups(game, amelie, card).find((entry) => entry.value === target.abilityChoice);
    if (!group) return { handled: true, keepCard: true };
    const shieldTarget = game.board.troops.find((unit) => unit.id === card.amelieShieldTargetId && unit.hp > 0);
    const shield = shieldTarget?.effects.find((effect) => effect.id === card.amelieShieldId);
    if (shield) {
      for (const participant of group.units) {
        game.spendAC(participant, data.participantAcCost);
        const sacrificed = sacrifice(game, participant, data.participantHealthSacrificeFraction);
        shield.remainingAmount += sacrificed * data.shieldPerHealthSacrificed;
      }
    }
    card.choiceOptions = participantGroups(game, amelie, card).map(({ value, label }) => ({ value, label }));
    card.choicePrompt = `Choose another participating hero group (${card.choiceOptions.length} remaining).`;
    return { handled: true, keepCard: card.choiceOptions.length > 0 };
  }

  const shieldTarget = target;
  const sacrificed = sacrifice(game, amelie, data.selfHealthSacrificeFraction);
  const shieldId = `${abilityId}-${amelie.id}-${shieldTarget.id}`;
  const shieldAmount = sacrificed * data.shieldPerHealthSacrificed;
  shieldTarget.addEffect({
    id: shieldId, type: 'shield', remainingAmount: shieldAmount,
    remainingTurns: data.shieldDurationTurns, sourceUnit: amelie, sourceActionType: abilityId,
    displayLabel: 'Selfie solidaire', iconUrl: EFFECT_ICON_URLS.amelieImpenetrable,
  });
  shieldTarget.addEffect({
    id: `${data.regenerationEffectId}-${amelie.id}`, type: 'amelie-shared-regeneration',
    remainingTurns: data.shieldDurationTurns, sourceUnit: amelie, sourceActionType: abilityId,
    displayLabel: 'Régénération partagée', iconUrl: EFFECT_ICON_URLS.amelieImpenetrable,
  });
  moveAllyTowardAmelie(game, amelie, shieldTarget, amelie.effectiveAttributes.force * data.pullForceMultiplier);

  const options = participantGroups(game, amelie, card).map(({ value, label }) => ({ value, label }));
  card.amelieParticipationToken = `${amelie.id}:${game.turns.turnNumber}:${amelie.combatActionSequence}`;
  card.amelieShieldTargetId = shieldTarget.id;
  card.amelieShieldId = shieldId;
  card.targetingOverride = 'self';
  card.choiceMenuAfterCast = true;
  card.choiceOptions = options;
  card.choicePrompt = `Choose a hero group to strengthen the shield (${options.length} available).`;
  return { handled: true, keepCard: options.length > 0 };
}

export default { abilityId, getCastCosts, validateAbility, castAbility };
