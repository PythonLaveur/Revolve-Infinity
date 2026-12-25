import { HERO_STATS, PASSIVE_STATS } from '../../../stats/heroes/zvenko/index.js';
import { AbilityCard } from '../../../resources/cards/ability_card.js';
import { Troop } from '../../../combat/units/troop.js';
import { plantSeeds } from '../passive.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const DONATION_ABILITY_ID = 'zvenko_envoi_armes';
export const LAUNCH_ABILITY_ID = 'zvenko_lancement_offensive';

export function isPlayerHero(game, team, unit) {
  if (!unit || unit.team !== team || unit.hp <= 0 || unit.stats?.isMinion || unit.stats?.isSummon || unit.stats?.isNeutralMonster) return false;
  const player = game.players[team];
  return [...(player?.heroDeck.cards || []), ...(player?.heroHand.cards || [])].some((card) => card.troopId === unit.stats.id);
}

export function spawnDrone(game, owner, x, y, atk, hp, state) {
  const base = game.stats.zvenko_fpv_drone;
  if (!base) return null;
  const drone = new Troop({ ...base, atk, hp, size: 0.5 }, owner.team, x, y);
  drone.maxHp = hp;
  drone.summonedBy = owner;
  drone.stunned = false;
  drone.isDrone = true;
  drone.isSummon = true;
  drone.isZvenkoDrone = true;
  drone.zvenkoDroneState = state;
  drone.zvenkoOwnerId = owner.id;
  game.addTroop(drone, { resolve: false, registerWithPlayer: true });
  return drone;
}

export function addTemporaryAction(game, owner, id, options = {}) {
  const data = game.abilities[id];
  if (!data) return null;
  const card = game.players[owner.team].abilityHand.addTemporary(new AbilityCard(data));
  Object.assign(card, { expiresWithUnitId: owner.id, ownerTeam: owner.team, ...options });
  return card;
}

export function ensureDonationCard(game, owner, mobilization) {
  const hand = game.players[owner.team].abilityHand;
  let card = hand.cards.find((candidate) => candidate.abilityId === DONATION_ABILITY_ID && candidate.expiresWithUnitId === owner.id);
  if (!card) card = addTemporaryAction(game, owner, DONATION_ABILITY_ID, { allowAnyAlliedCaster: true });
  card.choiceOptions = game.board.troops.filter((unit) => unit !== owner && isPlayerHero(game, owner.team, unit) &&
    !mobilization.donatedHeroIds.includes(unit.id))
    .map((unit) => ({ value: unit.id, label: `${unit.stats.name} (${unit.ac.toFixed(0)} AC)` }));
  card.choicePrompt = 'Choisissez un héros allié vivant. Le don coûte 10 AC et réduit son ATK temporairement.';
  card.choiceMenuAfterCast = true;
  card.menuBackgroundUrl = new URL('../../../assets/heroes/zvenko/zvenko-menu-aide.png', import.meta.url).href;
  return card;
}

export function addLaunchCard(game, owner) {
  const hand = game.players[owner.team].abilityHand;
  if (hand.cards.some((card) => card.abilityId === LAUNCH_ABILITY_ID && card.expiresWithUnitId === owner.id)) return;
  addTemporaryAction(game, owner, LAUNCH_ABILITY_ID, {
    expiresAtTurn: game.turns.turnNumber + HERO_STATS.droneMobilization.waitAfterProductionTurns * 2,
  });
}

export function applyDonorPenalty(donor, stage) {
  const fractions = HERO_STATS.droneMobilization.donorPenaltyFractions;
  if (stage >= fractions.length || donor.hp <= 0) return;
  donor.zvenkoDonorPenaltyStage = stage;
  donor.addEffect({
    id: `zvenko-donor-atk-penalty-${donor.id}`, type: 'other', category: 'debuff',
    displayLabel: 'Envoi d’armes', statModifiers: { atk: 1 - fractions[stage] },
    remainingTurns: 1, sourceActionType: DONATION_ABILITY_ID, sourceUnit: donor,
  });
}

export function launchDrones(game, owner, target) {
  const mobilization = owner.zvenkoMobilization;
  if (!mobilization) return false;
  mobilization.launched = true;
  const data = HERO_STATS.droneMobilization;
  const pen = data.launchArmorPenBonus + owner.armorPenPercent * data.launchArmorPenZvenkoFraction;
  for (const unit of [...game.board.troops]) {
    if (!unit.isZvenkoDrone || unit.summonedBy !== owner) continue;
    if (unit.zvenkoDroneState === 'supporting') { unit.hp = 0; continue; }
    if (unit.zvenkoDroneState !== 'orbit') continue;
    unit.zvenkoDroneState = 'launched';
    unit.zvenkoLaunchPenPercent = pen;
    unit.focus = target;
    unit.addEffect({ id: `zvenko-launch-penetration-${unit.id}`, type: 'jungle-penetration',
      armorPenPercent: pen, activeUntilRemoved: true, sourceUnit: owner, sourceActionType: LAUNCH_ABILITY_ID });
  }
  game.players[owner.team].abilityHand.removeTemporary((card) => card.abilityId === DONATION_ABILITY_ID && card.expiresWithUnitId === owner.id);
  game.addEvent(`${owner.stats.name} launched the FPV offensive against ${target.stats.name}.`, owner.team);
  return true;
}

export function resolveDroneImpacts(game, owner) {
  for (const drone of [...game.board.troops].filter((unit) => unit.hp > 0 && unit.isZvenkoDrone &&
    unit.summonedBy === owner && unit.zvenkoDroneState === 'launched')) {
    const target = drone.focus;
    if (!target || target.hp <= 0 || !game.board.troops.includes(target)) { drone.hp = 0; continue; }
    if (edgeDistanceBetween(drone, target) > 0.5) continue;
    const raw = drone.effectiveScalingStats.atk * (1 + Math.max(0, target.hp) / Math.max(1, target.maxHp));
    plantSeeds(target, owner, raw * PASSIVE_STATS.seedFraction);
    game.damageWithAbility({ id: LAUNCH_ABILITY_ID, troop: 'zvenko', targeting: 'unit', damageType: 'physical', damage: raw }, drone, target);
    game.board.impacts.push({ kind: 'impact-sprite', spriteKey: 'zvenkoDrone', x: target.x, y: target.y,
      size: 30, remainingSeconds: 0.4 });
    drone.hp = 0;
    if (target.hp <= 0) for (const remaining of game.board.troops)
      if (remaining.isZvenkoDrone && remaining.summonedBy === owner && remaining.zvenkoDroneState === 'launched' && remaining.focus === target)
        remaining.hp = 0;
  }
}
