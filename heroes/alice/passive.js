import { PASSIVE_STATS } from '../../stats/heroes/alice/index.js';
import { HERO_STATS } from '../../stats/heroes/alice/index.js';
import { HERO_PASSIVE_ICON_URLS } from '../../assets/heroes/ability_icons.js';
import { EffectSystem } from '../../combat/effects/system.js';

export const heroId = 'alice';

function clearHatedTarget(alice) {
  if (alice.hatedTarget) EffectSystem.remove(alice.hatedTarget, (effect) => effect.id === `alice-hai-${alice.id}`);
  alice.hatedTarget = null;
  alice.hatedTargetId = null;
  alice.targetPriorityMultipliers ||= new Map();
  alice.targetPriorityMultipliers.clear();
}

function chooseHatedTarget(game, alice) {
  if (alice.judgmentZone || alice.hp <= 0) return;
  const enemy = game.board.troops
    .filter((unit) => unit.hp > 0 && unit.team !== alice.team && !unit.stats.isBuilding && Number.isFinite(unit.stats.force))
    .sort((a, b) => (a.effectiveScalingStats?.force ?? a.stats.force) - (b.effectiveScalingStats?.force ?? b.stats.force))[0];
  clearHatedTarget(alice);
  if (!enemy) return;
  alice.hatedTarget = enemy;
  alice.hatedTargetId = enemy.id;
  alice.targetPriorityMultipliers ||= new Map();
  alice.targetPriorityMultipliers.set(enemy.id, PASSIVE_STATS.hatedTargetPriorityMultiplier);
  enemy.addEffect({
    id: `alice-hai-${alice.id}`, type: 'hated-enemy', displayLabel: 'Ennemi haï · H.A.I.',
    iconUrl: HERO_PASSIVE_ICON_URLS.alice, isNegative: true, sourceUnit: alice,
  });
  game.addEvent(`${alice.stats.name} désigne ${enemy.stats.name} comme ennemi haï.`, alice.team);
}

export function beforeBasicAttack(_game, alice, target, profile) {
  if (!target) return;
  let bonus = 0;
  if (Number(target.attackRange) > PASSIVE_STATS.cowardTargetRangeThreshold)
    bonus += PASSIVE_STATS.cowardTargetDamageBonus;
  if (target.id === alice.hatedTargetId) bonus += PASSIVE_STATS.hatedTargetDamageBonus;
  profile.damageMultiplier = (profile.damageMultiplier || 1) * (1 + bonus);
}

export function onHealthDamage(game, alice, target) {
  if (target.team === alice.team && target.hp <= 0 && game.stats[target.stats?.id]) chooseHatedTarget(game, alice);
  if (alice.hatedTarget && alice.hatedTarget.hp <= 0 && !alice.judgmentZone) clearHatedTarget(alice);
}

export function onTurnStart(_game, alice) {
  if (alice.hatedTarget?.hp <= 0 && !alice.judgmentZone) clearHatedTarget(alice);
}

export default function createHeroBehavior() {
  return { heroId, beforeBasicAttack, onHealthDamage, onTurnStart };
}
