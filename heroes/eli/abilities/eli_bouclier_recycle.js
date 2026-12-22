import { HERO_STATS } from '../../../stats/heroes/eli/index.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = 'eli_bouclier_recycle';

function shieldEli(eli, amount, suffix) {
  if (!(amount > 0)) return;
  eli.addEffect({
    id: `${abilityId}-shield-${eli.id}-${suffix}`,
    type: 'shield',
    remainingAmount: amount,
    sourceUnit: eli,
    displayLabel: 'Bouclier recyclé',
  });
}

export function activateAbility(game, eli, data) {
  if (eli.stats.id !== HERO_STATS.id) return false;
  eli.eliRecycleShieldActiveUntil = (game.turns.turnNumber || 0) + data.duration;
  eli.eliRecycleArmorSequence ||= 0;
  eli.eliRecycleShieldSequence ||= 0;
  eli.addEffect({
    id: `${abilityId}-active-${eli.id}`,
    type: 'eli-recycle-active',
    remainingTurns: data.duration,
    sourceUnit: eli,
    displayLabel: 'Bouclier recyclé',
  });
  return true;
}

export function onAttacked(game, eli, target, source, incomingDamage) {
  if (eli.stats.id !== HERO_STATS.id || !source || source.team !== eli.team || target.team === eli.team || !(incomingDamage > 0)) return;
  if (!eli.effects.some((effect) => effect.type === 'eli-recycle-active')) return;
  if (!(source === eli || source.summonedBy === eli)) return;
  eli.eliRecycleArmorSequence ||= 0;
  eli.eliRecycleShieldSequence ||= 0;
  const armorBefore = Math.max(0, Number(target.armor ?? target.stats?.armor) || 0);
  if (!(armorBefore > 0)) return;
  const reduction = game.abilities[abilityId].armorReductionPerDamage;
  target.addEffect({
    id: `${abilityId}-armor-${eli.id}-${++eli.eliRecycleArmorSequence}`,
    type: 'armor-reduction-percent',
    amount: reduction,
    remainingTurns: game.abilities[abilityId].duration,
    sourceUnit: eli,
    sourceActionType: abilityId,
    displayLabel: 'Armure recyclée',
  });
  if (edgeDistanceBetween(eli, target) <= game.abilities[abilityId].targetRange) {
    const armorRemoved = armorBefore * reduction;
    const shieldAmount = armorRemoved * game.abilities[abilityId].shieldPerArmorReduced;
    eli.eliRecycleShieldSequence += 1;
    shieldEli(eli, shieldAmount, eli.eliRecycleShieldSequence);
  }
}

export function onHealthDamage(game, eli, target) {
  if (eli.stats.id !== HERO_STATS.id || target.hp > 0 || target.summonedBy !== eli || !target.stats?.isSummon) return;
  if (edgeDistanceBetween(eli, target) > game.abilities[abilityId].targetRange) return;
  eli.eliRecycleShieldSequence ||= 0;
  eli.eliRecycleShieldSequence += 1;
  shieldEli(eli, target.maxHp * game.abilities[abilityId].summonDeathShieldFraction,
    eli.eliRecycleShieldSequence);
}

export default { abilityId, activateAbility, onAttacked, onHealthDamage };
