import { Troop } from '../../../combat/units/troop.js';
import { AbilityCard } from '../../../resources/cards/ability_card.js';

export const abilityId = 'trump_hostile_takeover';

function takeoverData(game) {
  return game.abilities.trump_everyone_has_a_price;
}

function sourceSkills(game, pending) {
  if (pending.kind === 'dragon')
    return takeoverData(game).dragonAbilityIds.map((id) => game.abilities[id]).filter(Boolean);
  return Object.values(game.abilities)
    .filter((ability) => ability.troop === pending.heroId && !ability.temporaryActionOnly);
}

export function validateAbility(game, caster, data, _target, card) {
  if (data.id !== abilityId) return;
  if (!card.allowAnyAlliedCaster || card.ownerTeam !== caster.team)
    return { valid: false, message: 'This temporary action belongs to the allied team' };
  const pending = game.players[caster.team].pendingTakeover;
  if (!pending || pending.token !== card.takeoverToken || game.turns.turnNumber >= pending.expiresAtTurn)
    return { valid: false, message: 'The Hostile Takeover window has expired' };
  if (!pending.deployed) {
    const skills = sourceSkills(game, pending);
    if (skills.length !== takeoverData(game).takeoverChoicePoolSize)
      return { valid: false, message: 'Hostile Takeover requires exactly three active skills to choose from' };
    if (game.players[caster.team].ap < pending.cost)
      return { valid: false, message: `Hostile Takeover needs ${pending.cost} AP` };
  }
}

export function getCastCosts(_game, _caster, data) {
  if (data.id === abilityId) return { apCost: 0, acCost: 0 };
}

function buildBorrowedStats(sourceStats, multiplier) {
  return {
    ...sourceStats,
    hp: sourceStats.hp * multiplier,
    atk: sourceStats.atk * multiplier,
    apt: sourceStats.apt * multiplier,
    force: sourceStats.force * multiplier,
    isMinion: true,
    minionSize: sourceStats.minionSize || 'large',
  };
}

function chooseReturnPosition(pending, index, total, unitStats, usedPositions) {
  const saved = pending.members[index];
  if (saved && !usedPositions.some((position) => Math.hypot(position.x - saved.x, position.y - saved.y) < unitStats.size * 28))
    return { x: saved.x, y: saved.y };
  const offset = Math.PI * 2 * index / Math.max(1, total);
  const distance = unitStats.size * 56;
  for (let attempt = 0; attempt < total; attempt++) {
    const angle = offset + Math.PI * 2 * attempt / Math.max(1, total);
    const point = { x: pending.position.x + Math.cos(angle) * distance, y: pending.position.y + Math.sin(angle) * distance };
    if (!usedPositions.some((position) => Math.hypot(position.x - point.x, position.y - point.y) < unitStats.size * 28))
      return point;
  }
  return { ...pending.position };
}

function resetReturnedUnit(unit, stats, team, game, groupId, isDragon = false) {
  unit.stats = stats;
  unit.size = stats.size;
  unit.aggro = stats.aggro ?? 1;
  unit.maxHp = stats.hp;
  unit.hp = stats.hp;
  unit.team = team;
  unit.summonedBy = null;
  unit.ownerHeroId = null;
  unit.isClone = false;
  unit.isDrone = false;
  unit.isSummon = false;
  unit.isControllableMinion = true;
  unit.isTrumpBorrowedHero = !isDragon;
  unit.isTrumpRedeemedDragon = isDragon;
  unit.trumpDragonElement = isDragon ? stats.dragonElement : null;
  unit.directCardDeployment = false;
  unit.deploymentCardId = null;
  unit.borrowedAbilityIds = [];
  unit.borrowedGroupId = groupId;
  unit.takeoverActionToken = null;
  unit.squadId = groupId;
  unit.focus = null;
  unit.waypoints = [];
  unit.knockbackWaypoints = null;
  unit.dashingTo = null;
  unit.burrowed = false;
  unit.hoovering = false;
  unit.airborne = false;
  unit.stunned = false;
  unit.effects = [];
  if (!isDragon) {
    const stunTurns = game.abilities[abilityId].takeoverDeploymentStunTurns;
    if (stunTurns > 0) unit.addEffect({
      id: `trump-takeover-${groupId}-deployment-stun-${unit.id}`,
      type: 'stun',
      remainingTurns: stunTurns,
      displayLabel: 'Hostile Takeover deployment stun',
    });
  }
  unit.clearMomentum?.();
  unit.momentumConversionRateBonus = 0;
  unit.energy = Number.isFinite(stats.startingEnergy) ? stats.startingEnergy : 0;
  unit.energyIdleTurns = 0;
  unit.energyGeneratedThisTurn = false;
  unit.movementRemaining = stats.movement;
  unit.ac = stats.initialAC;
  unit.initialAC = stats.initialAC;
  unit.game = game;
}

function deployUnitSquad(game, team, pending, sourceStats) {
  const data = takeoverData(game);
  const stats = buildBorrowedStats(sourceStats, data.takeoverStatMultiplier);
  const groupId = pending.token;
  const originalUnits = pending.members.map((member) => member.unit);
  const activeCaptured = originalUnits.filter((unit, index) => originalUnits.indexOf(unit) === index &&
    unit.hp > 0 && game.board.troops.includes(unit));
  const units = [pending.targetUnit, ...activeCaptured.filter((unit) => unit !== pending.targetUnit)]
    .slice(0, pending.squadSize);
  const usedPositions = [];

  for (let index = 0; index < pending.squadSize; index++) {
    let unit = units[index];
    if (!unit) {
      const position = chooseReturnPosition(pending, index, pending.squadSize, stats, usedPositions);
      unit = new Troop(stats, team, position.x, position.y);
    }
    if (game.players[unit.team]?.units)
      game.players[unit.team].units = game.players[unit.team].units.filter((owned) => owned !== unit);
    const alreadyOnBoard = game.board.troops.includes(unit);
    resetReturnedUnit(unit, stats, team, game, groupId);
    if (game.ensureBuildingBridgeClearance && !game.ensureBuildingBridgeClearance(unit)) {
      unit.hp = 0;
      continue;
    }
    if (!alreadyOnBoard) game.addTroop(unit);
    game.players[team].units.push(unit);
    usedPositions.push({ x: unit.x, y: unit.y });
    game.applyHeroHook(unit, 'onDeployed');
  }
  game.loadDraftedHeroBehavior(pending.heroId);
  game.addEvent(`${stats.name}${pending.squadSize > 1 ? `'s complete squad (${pending.squadSize})` : ''} redeployed independently.`, team);
  return { groupId, units: game.board.troops.filter((unit) => unit.borrowedGroupId === groupId) };
}

function deployDragon(game, team, pending) {
  const stats = { ...game.stats.trump_dragon, dragonElement: pending.dragonVariantId };
  const dragon = new Troop(stats, team, pending.position.x, pending.position.y);
  resetReturnedUnit(dragon, stats, team, game, pending.token, true);
  dragon.trumpEaglesSpawned = true;
  game.addTroop(dragon, { resolve: true });
  game.loadDraftedHeroBehavior('trump_dragon');
  game.addEvent(`${pending.dragonVariantId} dragon was redeemed without its neutral shield.`, team);
  return { groupId: pending.token, units: [dragon] };
}

function grantChosenSkills(game, team, pending, skillIds) {
  const data = takeoverData(game);
  const units = game.board.troops.filter((unit) => unit.borrowedGroupId === pending.token && unit.hp > 0);
  for (const unit of units) unit.borrowedAbilityIds = [...skillIds];
  for (const skillId of skillIds) {
    const skillData = game.abilities[skillId];
    const skill = new AbilityCard(skillData);
    if (skillData.takeoverDiscountEligible !== false) {
      skill.apCost = Math.round(skill.apCost * data.takeoverAbilityApMultiplier);
      skill.apCostOverride = skill.apCost;
    }
    skill.borrowerId = units[0]?.id;
    skill.borrowedGroupId = pending.token;
    skill.expiresWithGroupId = pending.token;
    skill.isTemporaryBorrowedAbility = true;
    game.players[team].abilityHand.addTemporary(skill);
  }
  game.addEvent(`${pending.heroId}'s redeemed unit(s) can use two borrowed skills.`, team);
}

export function castAbility(game, caster, data, context) {
  if (data.id !== abilityId) return;
  const player = game.players[caster.team];
  const pending = player.pendingTakeover;
  if (!pending || pending.token !== context.card.takeoverToken) return { handled: true, keepCard: true };

  if (!pending.deployed) {
    if (player.ap < pending.cost) {
      game.message = `Hostile Takeover needs ${pending.cost} AP`;
      return { handled: true, keepCard: true };
    }
    player.ap -= pending.cost;
    const deployed = pending.kind === 'dragon'
      ? deployDragon(game, caster.team, pending)
      : deployUnitSquad(game, caster.team, pending, game.stats[pending.heroId]);
    pending.deployed = true;
    pending.selectedSkillIds = [];
    pending.borrowedGroupId = deployed.groupId;
    context.card.expiresWithGroupId = deployed.groupId;
    context.card.choiceOptions = sourceSkills(game, pending).map((ability) => ({ value: ability.id, label: ability.name }));
    context.card.choiceMenuAfterCast = true;
    context.card.choicePrompt = `Choose two of ${context.card.choiceOptions.length} active skills (0/2 selected).`;
    game.addEvent('Choose two active skills for the redeployed unit.', caster.team);
    return { handled: true, keepCard: true };
  }

  const skills = sourceSkills(game, pending);
  const chosen = context.target?.abilityChoice;
  if (!skills.some((ability) => ability.id === chosen) || pending.selectedSkillIds.includes(chosen))
    return { handled: true, keepCard: true };
  pending.selectedSkillIds.push(chosen);
  const remaining = skills.filter((ability) => !pending.selectedSkillIds.includes(ability.id));
  if (pending.selectedSkillIds.length < takeoverData(game).takeoverAbilityCount) {
    context.card.choiceOptions = remaining.map((ability) => ({ value: ability.id, label: ability.name }));
    context.card.choiceMenuAfterCast = true;
    context.card.choicePrompt = `Choose two active skills (${pending.selectedSkillIds.length}/2 selected).`;
    return { handled: true, keepCard: true };
  }

  grantChosenSkills(game, caster.team, pending, [...pending.selectedSkillIds]);
  player.abilityHand.removeTemporary((card) => card.takeoverToken === pending.token);
  player.pendingTakeover = null;
  return { handled: true };
}

export default { abilityId, validateAbility, getCastCosts, castAbility };
