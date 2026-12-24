import data from '../../../stats/heroes/milo/abilities/milo_un_pour_tous.js';
import reactivationData from '../../../stats/heroes/milo/abilities/milo_plus_jamais_seul.js';
import { isNegativeEffect, EffectSystem } from '../../../combat/effects/system.js';

export const abilityId = data.id;

function miloFor(game, caster, card) {
  return game.board.troops.find((unit) => unit.id === card.miloOwnerId && unit.hp > 0) || caster;
}

function companionFor(game, card) {
  return game.board.troops.find((unit) => unit.id === card.miloCompanionId &&
    unit.stats.id === 'milo_companion' && unit.hp > 0) || null;
}

function participantUnits(game, caster, card) {
  const milo = miloFor(game, caster, card);
  const companion = companionFor(game, card);
  const centers = [milo, companion].filter(Boolean);
  return game.board.troops.filter((unit) => {
    if (unit.team !== caster.team || unit.hp <= 0 || !centers.length) return false;
    const isCompanion = unit.id === card.miloCompanionId && unit.stats.id === 'milo_companion';
    const isHero = unit.stats.countsAsHero !== false && !unit.stats.isMinion && !unit.stats.isSummon &&
      !unit.stats.isBuilding && !unit.isClone && !unit.isDrone && game.stats[unit.stats.id];
    return (isHero || isCompanion) && centers.some((center) =>
      Math.hypot(unit.x - center.x, unit.y - center.y) - unit.collisionRadius - center.collisionRadius <= data.participantRange);
  });
}

function canTransfer(effect) {
  if (!effect || effect.transferable === false) return false;
  return effect.transferable === true || isNegativeEffect(effect);
}

function donationEffects(unit) {
  return unit.effects.map((effect, index) => ({ effect, index })).filter(({ effect }) => canTransfer(effect));
}

function unitLabel(unit) {
  return unit.stats.name || unit.stats.id;
}

function setChoices(card, prompt, options) {
  card.choicePrompt = prompt;
  card.choiceOptions = options;
}

function updateOptions(game, caster, card) {
  const participants = participantUnits(game, caster, card);
  const usedDonors = Object.keys(card.miloDonated || {}).filter((unitId) => card.miloDonated[unitId] > 0);

  if (card.miloStage === 'choose-donor') {
    const options = participants.map((unit) => {
      const effectCount = donationEffects(unit).length;
      const donationLimitReached = !usedDonors.includes(unit.id) && usedDonors.length >= data.maxParticipants;
      return {
        value: `donor:${unit.id}`,
        label: `${unitLabel(unit)} · ${effectCount} transferable effect${effectCount === 1 ? '' : 's'}${donationLimitReached ? ' · participant limit reached' : ''}`,
      };
    });
    options.push({ value: 'finish-donations', label: 'Finish collecting effects' });
    setChoices(card, 'Choose an allied hero or Milo’s companion to inspect their transferable negative effects.', options);
    return;
  }

  if (card.miloStage === 'choose-donation') {
    const donor = participants.find((unit) => unit.id === card.miloSelectedDonorId);
    const options = [];
    if (donor && donor.hp / Math.max(1, donor.maxHp) <= data.donationHealthThreshold) {
      const donorLimitReached = (card.miloDonated?.[donor.id] || 0) >= data.maxEffectsPerParticipant;
      if (!donorLimitReached) {
        for (const { effect, index } of donationEffects(donor))
          options.push({ value: `donate:${donor.id}:${index}`, label: `${effect.displayLabel || effect.type} · ${effect.remainingTurns ?? '∞'} turns` });
      }
      if (!options.length)
        options.push({ value: 'skip-donor', label: donorLimitReached ? 'This participant has donated their maximum' : 'No transferable negative effects' });
    } else if (donor) {
      options.push({ value: 'skip-donor', label: 'Too healthy to donate an effect' });
    }
    options.push({ value: 'back-to-donors', label: 'Back to participant list' });
    setChoices(card, donor ? `Choose a negative effect to move from ${unitLabel(donor)} into the shared pool.` : 'That participant is no longer available.', options);
    return;
  }

  if (card.miloStage === 'choose-pool-effect') {
    const options = (card.miloPool || []).map((effect, index) => ({
      value: `pool:${index}`,
      label: `${index + 1}. ${effect.displayLabel || effect.type}`,
    }));
    if (options.length) options.push({ value: 'finish-assignments', label: 'Assign remaining effects to Milo and his companion' });
    setChoices(card, options.length ? 'Choose a pooled effect, then choose which nearby participant receives it.' : 'The shared pool is empty.', options);
    return;
  }

  if (card.miloStage === 'choose-recipient') {
    const options = participants
      .filter((unit) => unit.hp / Math.max(1, unit.maxHp) >= data.receptionHealthThreshold &&
        (card.miloReceived?.[unit.id] || 0) < data.maxEffectsPerParticipant)
      .map((unit) => ({ value: `receive:${unit.id}`, label: unitLabel(unit) }));
    options.push({ value: 'back-to-pool', label: 'Back to shared pool' });
    const effect = card.miloPool?.[card.miloSelectedPoolIndex];
    setChoices(card, `Choose who receives ${effect?.displayLabel || effect?.type || 'the selected effect'}.`, options);
    return;
  }

  setChoices(card, 'No participants are available.', [{ value: 'finish-exchange', label: 'Close exchange' }]);
}

function transferEffect(game, caster, card, effect, recipient) {
  if (!effect || !recipient || recipient.hp <= 0) return false;
  if (effect.miloPsychologicalTransfer) {
    game.applyPsychologicalDamage(recipient, effect.miloPsychologicalTransfer.type,
      effect.miloPsychologicalTransfer.amount, effect.miloPsychologicalTransfer.sourceUnit,
      { sourceActionType: effect.sourceActionType || abilityId });
  } else {
    recipient.addEffect({
      ...effect,
      id: `${effect.id || effect.type}-shared-${game.turns.turnNumber}-${recipient.id}-${card.miloTransferSequence++}`,
      receivedThroughOneForAll: true,
    });
  }
  card.miloReceived[recipient.id] = (card.miloReceived[recipient.id] || 0) + 1;
  if (!card.miloParticipants.includes(recipient.id)) card.miloParticipants.push(recipient.id);
  return true;
}

function assignRemainderToMiloThenCompanion(game, caster, card) {
  const milo = miloFor(game, caster, card);
  const companion = companionFor(game, card);
  const orderedRecipients = [milo, ...(companion ? [companion] : []), ...Array(card.miloPool.length).fill(milo)];
  while (card.miloPool.length) {
    const recipient = orderedRecipients.shift() || milo;
    transferEffect(game, caster, card, card.miloPool.shift(), recipient);
  }
}

function removeFromDonor(game, donor, effect) {
  if (effect.type === 'psychological-damage-meter' && effect.psychologicalDamageType) {
    const meter = donor.psychologicalMeters?.[effect.psychologicalDamageType];
    const amount = meter?.amount || 0;
    game.reducePsychologicalDamage(donor, effect.psychologicalDamageType, amount);
    return {
      displayLabel: effect.displayLabel,
      sourceUnit: effect.sourceUnit || donor,
      sourceActionType: effect.sourceActionType,
      miloPsychologicalTransfer: {
        type: effect.psychologicalDamageType,
        amount,
        sourceUnit: effect.sourceUnit || donor,
      },
    };
  }
  EffectSystem.remove(donor, (active) => active === effect);
  return { ...effect, sourceUnit: effect.sourceUnit || donor };
}

export function castAbility(game, caster, ability, context) {
  if (ability.id !== abilityId) return null;
  const card = context.card;
  const choice = context.target?.abilityChoice;
  card.miloPool ||= [];
  card.miloDonated ||= {};
  card.miloReceived ||= {};
  card.miloParticipants ||= [];
  card.miloTransferSequence ||= 0;

  if (!card.miloStage) card.miloStage = 'choose-donor';
  else if (choice === 'finish-donations') {
    card.miloStage = card.miloPool.length ? 'choose-pool-effect' : 'complete';
  } else if (choice === 'finish-assignments') {
    assignRemainderToMiloThenCompanion(game, caster, card);
    card.miloStage = 'complete';
  } else if (choice === 'finish-exchange') {
    card.miloStage = 'complete';
  } else if (choice === 'back-to-donors') {
    card.miloStage = 'choose-donor';
    card.miloSelectedDonorId = null;
  } else if (choice === 'back-to-pool') {
    card.miloStage = 'choose-pool-effect';
    card.miloSelectedPoolIndex = null;
  } else if (choice === 'skip-donor') {
    card.miloStage = 'choose-donor';
    card.miloSelectedDonorId = null;
  } else if (typeof choice === 'string' && choice.startsWith('donor:')) {
    const donorId = choice.slice('donor:'.length);
    const donor = participantUnits(game, caster, card).find((unit) => unit.id === donorId);
    const usedDonors = Object.keys(card.miloDonated).filter((unitId) => card.miloDonated[unitId] > 0);
    if (donor && (usedDonors.includes(donor.id) || usedDonors.length < data.maxParticipants)) {
      card.miloSelectedDonorId = donor.id;
      card.miloStage = 'choose-donation';
    }
  } else if (typeof choice === 'string' && choice.startsWith('donate:')) {
    const [, donorId, rawIndex] = choice.split(':');
    const donor = participantUnits(game, caster, card).find((unit) => unit.id === donorId);
    const effect = donor?.effects[Number(rawIndex)];
    if (donor && effect && donor.hp / Math.max(1, donor.maxHp) <= data.donationHealthThreshold &&
        canTransfer(effect) && (card.miloDonated[donorId] || 0) < data.maxEffectsPerParticipant) {
      card.miloPool.push(removeFromDonor(game, donor, effect));
      card.miloDonated[donorId] = (card.miloDonated[donorId] || 0) + 1;
      if (!card.miloParticipants.includes(donorId)) card.miloParticipants.push(donorId);
      card.miloStage = 'choose-donor';
      card.miloSelectedDonorId = null;
    }
  } else if (typeof choice === 'string' && choice.startsWith('pool:')) {
    const index = Number(choice.slice('pool:'.length));
    if (card.miloPool[index]) {
      card.miloSelectedPoolIndex = index;
      card.miloStage = 'choose-recipient';
    }
  } else if (typeof choice === 'string' && choice.startsWith('receive:')) {
    const recipientId = choice.slice('receive:'.length);
    const recipient = participantUnits(game, caster, card).find((unit) => unit.id === recipientId);
    const effect = card.miloPool[card.miloSelectedPoolIndex];
    if (recipient && effect && recipient.hp / Math.max(1, recipient.maxHp) >= data.receptionHealthThreshold &&
        (card.miloReceived[recipientId] || 0) < data.maxEffectsPerParticipant) {
      card.miloPool.splice(card.miloSelectedPoolIndex, 1);
      transferEffect(game, caster, card, effect, recipient);
      card.miloSelectedPoolIndex = null;
      card.miloStage = card.miloPool.length ? 'choose-pool-effect' : 'complete';
    }
  }

  if (card.miloStage === 'complete') {
    card.choiceMenuAfterCast = false;
    game.addEvent(`One for All redistributed ${card.miloReceived && Object.values(card.miloReceived).reduce((sum, count) => sum + count, 0) || 0} effect(s).`, caster.team);
    return { handled: true };
  }
  card.apCostOverride = 0;
  card.choiceMenuAfterCast = true;
  updateOptions(game, caster, card);
  return { handled: true, keepCard: true };
}

export function validateAbility(game, caster, ability, _target, card) {
  if (ability.id !== abilityId || !card?.temporaryAction || card.ownerTeam !== caster.team) return null;
  if (!companionFor(game, card)) return { valid: false, message: 'Milo’s companion is no longer available.' };
  return null;
}

export default { abilityId, castAbility, validateAbility };
