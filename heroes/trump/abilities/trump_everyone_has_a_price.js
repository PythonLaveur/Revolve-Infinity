import { AbilityCard } from '../../../resources/cards/ability_card.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';

export const abilityId = 'trump_everyone_has_a_price';

function takeoverData(game) {
  return game.abilities[abilityId];
}

function isValidTarget(target) {
  if (target?.isNeutralDragonTarget) return target.dragon?.alive === true;
  if (!target?.stats || target.stats.isBuilding || target.stats.isNeutralMonster || target.isClone || target.isDrone ||
      target.isSummon || target.stats.isSummon || target.summonedBy) return false;
  const isMinion = Boolean(target.isMinion || target.stats.isMinion);
  return !isMinion || Boolean(target.directCardDeployment);
}

function targetInkCost(target, data) {
  return target?.isNeutralDragonTarget
    ? data.dragonFictionalInkCost
    : Number(target?.stats?.inkCost) || 0;
}

function livingDirectSquad(game, target) {
  if (!target.squadId) return [target];
  return game.board.troops.filter((unit) => unit.squadId === target.squadId && unit.team === target.team &&
    unit.hp > 0 && !unit.summonedBy && !unit.isClone && !unit.isDrone && !unit.isSummon &&
    !unit.stats?.isSummon && (!unit.stats?.isMinion || unit.directCardDeployment));
}

function effectiveSourceStats(target) {
  const attributes = target.stats || {};
  return {
    atk: Number(attributes.atk) || 0,
    apt: Number(attributes.apt) || 0,
    force: Number(attributes.force) || 0,
    movement: Number(attributes.movement) || 0,
    armor: Number(target.armor ?? attributes.armor) || 0,
    magicResist: Number(target.magicResist ?? attributes.magicResist) || 0,
    size: Number(target.size ?? target.stats?.size) || 0,
    mass: Number(target.stats?.mass) || 0,
    acPerTurn: Number(target.stats?.acPerTurn) || 0,
    hp: Number(target.maxHp ?? target.stats?.hp) || 0,
    currentHp: Number(target.hp) || 0,
  };
}

function copyStats(stats) {
  return Object.assign(Object.create(Object.getPrototypeOf(stats) || Object.prototype), stats);
}

function addTheftToUnit(unit, sourceStats, fraction) {
  if (!unit.trumpTheftBaseStats) {
    unit.trumpTheftBaseStats = copyStats(unit.stats);
    unit.trumpTheftBaseMaxHp = unit.maxHp;
  }
  const base = unit.trumpTheftBaseStats;
  const totals = unit.trumpTheftBonuses || (unit.trumpTheftBonuses = {});
  for (const [attribute, value] of Object.entries(sourceStats))
    totals[attribute] = (totals[attribute] || 0) + value * fraction;

  const stats = copyStats(base);
  for (const attribute of ['atk', 'apt', 'force', 'movement', 'armor', 'magicResist', 'mass', 'acPerTurn'])
    stats[attribute] = (Number(base[attribute]) || 0) + totals[attribute];
  stats.hp = (Number(base.hp) || 0) + totals.hp;
  stats.size = (Number(base.size) || 0) + totals.size;
  unit.stats = stats;
  unit.size = (Number(base.size) || 0) + totals.size;
  unit.maxHp = unit.trumpTheftBaseMaxHp + totals.hp;
  unit.hp += sourceStats.currentHp * fraction;
}

function addPermanentTheft(game, trump, target, data) {
  const affected = target.squadId ? livingDirectSquad(game, target) : [target];
  const stolen = affected.map((unit) => ({ unit, stats: effectiveSourceStats(unit) }));
  const recipients = [trump, ...game.board.troops.filter((unit) => unit.isTrumpEagle && unit.summonedBy === trump && unit.hp > 0)];
  for (const { unit, stats } of stolen) {
    for (const recipient of recipients) addTheftToUnit(recipient, stats, data.statTheftFraction);
    if (unit.isNeutralDragonTarget) {
      const bar = unit.dragon.bars[unit.attackingTeam];
      bar.maxHp = Math.max(1, bar.maxHp - stats.hp * data.statTheftFraction);
      bar.hp = Math.min(bar.maxHp, Math.max(1, bar.hp - stats.currentHp * data.statTheftFraction));
      bar.damageBarHp = Math.min(bar.damageBarHp, bar.maxHp);
      continue;
    }
    const reduced = copyStats(unit.stats);
    for (const attribute of ['atk', 'apt', 'force', 'movement', 'armor', 'magicResist', 'mass', 'acPerTurn'])
      reduced[attribute] = Math.max(0, (Number(reduced[attribute]) || 0) - stats[attribute] * data.statTheftFraction);
    reduced.size = Math.max(0.1, (Number(reduced.size) || 0) - stats.size * data.statTheftFraction);
    reduced.hp = Math.max(1, (Number(reduced.hp) || 0) - stats.hp * data.statTheftFraction);
    unit.stats = reduced;
    unit.size = reduced.size;
    unit.maxHp = Math.max(1, unit.maxHp - stats.hp * data.statTheftFraction);
    unit.hp = Math.min(unit.maxHp, Math.max(1, unit.hp - stats.currentHp * data.statTheftFraction));
  }
}

function addTakeoverAction(game, ownerTeam, pending) {
  const player = game.players[ownerTeam];
  const existing = player.abilityHand.cards.find((card) => card.takeoverToken === pending.token);
  if (existing) {
    player.pendingTakeover = pending;
    pending.card = existing;
    return existing;
  }
  player.pendingTakeover = pending;
  const card = new AbilityCard(game.abilities.trump_hostile_takeover);
  card.apCost = pending.cost;
  card.apCostOverride = 0;
  card.allowAnyAlliedCaster = true;
  card.ownerTeam = ownerTeam;
  card.expiresAtTurn = pending.expiresAtTurn;
  card.choiceOptions = [];
  card.takeoverToken = pending.token;
  card.iconTroopId = pending.kind === 'dragon' ? 'trump' : pending.heroId;
  player.abilityHand.addTemporary(card);
  pending.card = player.abilityHand.cards.at(-1);
  game.addEvent(`Hostile Takeover is available for ${takeoverData(game).secondActivationLifetimeTurns} turns.`, ownerTeam);
}

function createUnitTakeover(game, target, effect) {
  if (target.takeoverActionToken) return;
  const ownerTeam = effect.takeoverOwnerTeam;
  const sourceStats = game.stats[effect.originalHeroId];
  const squadId = target.squadId || null;
  const members = squadId
    ? game.board.troops.filter((unit) => unit.squadId === squadId && !unit.summonedBy && !unit.isClone &&
      !unit.isDrone && !unit.isSummon && !unit.stats?.isSummon)
    : [target];
  const data = takeoverData(game);
  const cardCostInk = Number(sourceStats?.inkCost) || 0;
  const token = `trump-takeover-${ownerTeam}-${target.id}-${game.turns.turnNumber}`;
  target.takeoverActionToken = token;
  addTakeoverAction(game, ownerTeam, {
    kind: 'unit',
    heroId: effect.originalHeroId,
    targetUnit: target,
    squadId,
    squadSize: squadId ? Math.max(sourceStats?.squadSize || members.length, members.length) : 1,
    members: members.map((unit) => ({ unit, x: unit.x, y: unit.y })),
    position: { x: target.x, y: target.y },
    cost: Math.round(cardCostInk * data.secondActivationInkFraction),
    expiresAtTurn: game.turns.turnNumber + data.secondActivationLifetimeTurns,
    token,
  });
}

function createDragonTakeover(game, dragon) {
  const mark = dragon.trumpTakeoverMark;
  if (!mark) return;
  const data = takeoverData(game);
  addTakeoverAction(game, mark.ownerTeam, {
    kind: 'dragon',
    heroId: 'trump_dragon',
    dragonVariantId: dragon.variant.id,
    targetUnit: null,
    position: { x: dragon.x, y: dragon.y },
    cost: Math.round(data.dragonFictionalInkCost * data.secondActivationInkFraction),
    expiresAtTurn: game.turns.turnNumber + data.secondActivationLifetimeTurns,
    token: `trump-dragon-takeover-${mark.ownerTeam}-${game.turns.turnNumber}`,
  });
  dragon.trumpTakeoverMark = null;
}

export function validateAbility(game, _trump, data, target) {
  if (data.id === abilityId && !isValidTarget(target))
    return { valid: false, message: 'Everyone Has a Price targets heroes, direct card-deployed minions, or the neutral dragon' };
}

export function getCastCosts(game, _trump, data, target) {
  if (data.id !== abilityId) return;
  return {
    apCost: Math.round(targetInkCost(target, data) * data.firstActivationInkFraction),
    acCost: data.acCost,
  };
}

export function castAbility(game, trump, data, context) {
  if (data.id !== abilityId) return;
  const target = context.target;
  addPermanentTheft(game, trump, target, data);

  if (target.isNeutralDragonTarget) {
    target.dragon.trumpTakeoverMark = { ownerTeam: trump.team, ownerTrumpId: trump.id };
    target.dragon.onDefeated = (defeatedDragon) => createDragonTakeover(game, defeatedDragon);
    game.addEvent(`${target.dragon.variant.name} was marked for Hostile Takeover.`, trump.team);
    return { handled: true };
  }

  const affected = livingDirectSquad(game, target);
  const iconUrl = ABILITY_ICON_URLS[data.id];
  for (const unit of affected) {
    unit.addEffect({
      id: `${data.id}-${trump.id}-${target.squadId || target.id}-${unit.id}`,
      type: 'debuff',
      remainingTurns: data.duration,
      sourceUnit: trump,
      displayLabel: 'Everyone Has a Price',
      iconUrl,
      takeoverOwnerId: trump.id,
      takeoverOwnerTeam: trump.team,
      originalHeroId: target.stats.id,
    });
  }
  game.addEvent(`${target.squadId ? `${target.stats.name}'s squad` : target.stats.name} was marked; Trump and his eagles stole 10% of its attributes.`, trump.team);
  return { handled: true };
}

export function onHealthDamage(game, _observer, target) {
  if (target.hp > 0) return;
  const effect = target.effects?.find((item) => item.id?.startsWith(`${abilityId}-`) && item.takeoverOwnerTeam !== undefined);
  if (!effect) return;
  const squadSurvives = target.squadId && game.board.troops.some((unit) =>
    unit !== target && unit.squadId === target.squadId && unit.hp > 0 &&
    unit.effects?.some((item) => item.id?.startsWith(`${abilityId}-`) && item.takeoverOwnerTeam === effect.takeoverOwnerTeam));
  if (squadSurvives) return;
  createUnitTakeover(game, target, effect);
}

export default { abilityId, validateAbility, getCastCosts, castAbility, onHealthDamage };
