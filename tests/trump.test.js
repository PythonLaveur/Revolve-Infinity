import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { AbilityCard } from '../resources/cards/ability_card.js';
import { HERO_STATS, EAGLE_STATS } from '../stats/heroes/trump/stats.js';
import { ABILITY as WALL } from '../stats/heroes/trump/abilities/trump_build_the_wall.js';
import { ABILITY as BORDER } from '../stats/heroes/trump/abilities/trump_tariff_line.js';
import wallBehavior from '../heroes/trump/abilities/trump_build_the_wall.js';
import borderBehavior from '../heroes/trump/abilities/trump_tariff_line.js';
import passiveBehavior from '../heroes/trump/passive.js';
import takeoverBehavior from '../heroes/trump/abilities/trump_hostile_takeover.js';
import priceBehavior from '../heroes/trump/abilities/trump_everyone_has_a_price.js';
import { DeploymentSystem } from '../core/player/deployment.js';
import { HERO_STATS as LISNARD_STATS } from '../stats/heroes/david_lisnard/stats.js';
import { HERO_STATS as NINJA_STATS } from '../stats/heroes/ninja/stats.js';
import { findPath } from '../core/movement/pathfinding.js';
import { NeutralDragon } from '../jungle/dragons/dragon.js';
import { TRUMP_DRAGON_STATS, TRUMP_DRAGON_ABILITIES } from '../stats/dragons/trump_redeemed_dragon.js';
import { abilityCanSelectArenaTargets, cancelTargetingContinuation } from '../core/player/targeting.js';

test('cancelling a partial two-point cast clears both the UI continuation and Trump first-click state', () => {
  for (const [ability, behavior, pendingKey] of [
    [BORDER, borderBehavior, 'pendingTariffLineStart'],
    [WALL, wallBehavior, 'pendingWallStart'],
  ]) {
    const caster = { [pendingKey]: { x: 120, y: 80 } };
    const game = {
      targetingContinuation: { caster, abilityId: ability.id, previewData: { start: caster[pendingKey] } },
      applyHeroHook(unit, hook, id) { behavior[hook]?.(this, unit, id); },
    };
    assert.equal(cancelTargetingContinuation(game), true);
    assert.equal(game.targetingContinuation, null);
    assert.equal(caster[pendingKey], null);
  }
});

test('Build the Wall has per-segment AP cost, stat-scaled HP and one capsule-sized sprite per segment', () => {
  const trump = new Troop(HERO_STATS, 0, 500, 300);
  const placed = [];
  const game = { turns: { turnNumber: 8 }, addTroop: (unit) => placed.push(unit) };
  const expectedHp = Math.round(trump.maxHp * 3 + trump.effectiveScalingStats.apt * 7);
  const first = wallBehavior.castAbility(game, trump, WALL, { x: 400, y: 300 });
  assert.equal(first.continueTargeting, true);
  assert.deepEqual(first.previewData.start, { x: 400, y: 300 });
  const castCosts = wallBehavior.getCastCosts(game, trump, WALL, null, null, 520, 300);
  assert.equal(castCosts.apCost, 150);
  assert.equal(castCosts.acCost, 10);
  wallBehavior.castAbility(game, trump, WALL, { x: 520, y: 300 });
  assert.equal(placed.length, 2);
  assert.ok(placed.every((segment) => segment.stats.hp === expectedHp));
  assert.ok(placed.every((segment) => segment.stats.size === 1));
  assert.ok(placed.every((segment) => segment.collisionShape.length === 56 && segment.collisionShape.width === 14));
  assert.ok(placed.every((segment) => segment.stats.visuals.bodySpriteWidth === 56 && segment.stats.visuals.bodySpriteHeight === 14));
  assert.equal(placed[0].obstacleGroupId, placed[1].obstacleGroupId);
});

test('Build the Wall keeps diagonal art rotated to the hitbox angle', () => {
  const trump = new Troop(HERO_STATS, 0, 500, 300);
  const placed = [];
  const game = { turns: { turnNumber: 8 }, addTroop: (unit) => placed.push(unit) };
  wallBehavior.castAbility(game, trump, WALL, { x: 400, y: 300 });
  wallBehavior.castAbility(game, trump, WALL, { x: 456, y: 356 });
  assert.equal(placed.length, 1);
  assert.equal(placed[0].stats.visuals.bodySpriteKey, 'trumpWallMinus45');
  assert.ok(Math.abs(placed[0].stats.visuals.bodySpriteBaseAngle - Math.PI / 4) < 1e-8);
  assert.ok(Math.abs(placed[0].facing - Math.PI / 4) < 1e-8);
});

test('The Great Tariff steals Energy for allied cross-border hits and taxes enemy hits', () => {
  const trump = new Troop(HERO_STATS, 0, 400, 200);
  const gainedEnergy = (id, team, x, energy, usesEnergy = true) => ({
    id, team, x, y: 200, energy, stats: { usesEnergy },
  });
  const target = gainedEnergy('target', 1, 550, 20);
  const allied = gainedEnergy('allied', 0, 450, 0);
  const eagle = gainedEnergy('eagle', 0, 450, 0, false);
  eagle.isTrumpEagle = true;
  eagle.summonedBy = trump;
  const nonEnergyAlly = gainedEnergy('non-energy-ally', 0, 450, 0, false);
  const enemyAttacker = gainedEnergy('enemy-attacker', 1, 550, 0, false);
  const game = {
    turns: { turnNumber: 1, currentTeam: 0 },
    players: [
      { ink: 0, ap: 0, loseInk() { return 0; } },
      { ink: 100, ap: 0, loseInk(amount) { const lost = Math.min(this.ink, amount); this.ink -= lost; return lost; } },
    ],
    board: { visualZones: [] },
    abilities: { [BORDER.id]: BORDER },
    addEvent() {},
    loseEnergy(unit, amount) {
      const lost = Math.min(unit.energy, amount);
      unit.energy -= lost;
      return -lost;
    },
    gainEnergy(unit, amount) { unit.energy += amount; return amount; },
  };
  borderBehavior.castAbility(game, trump, BORDER, { x: 500, y: 100 });
  borderBehavior.castAbility(game, trump, BORDER, { x: 500, y: 300 });
  const opposingTarget = gainedEnergy('opposing-target', 1, 550, 10);
  trump.game = {
    applyHeroHook(unit, hook, ...args) {
      return borderBehavior[hook]?.(game, unit, ...args);
    },
  };
  assert.equal(trump.attackRangeAgainst(opposingTarget), HERO_STATS.range + 70);
  assert.equal(trump.attackStyleAgainst(opposingTarget), 'ranged');
  const sameSideTarget = gainedEnergy('same-side-target', 1, 450, 10);
  assert.equal(trump.attackRangeAgainst(sameSideTarget), HERO_STATS.range);
  assert.equal(trump.attackStyleAgainst(sameSideTarget), 'melee');

  borderBehavior.onBasicAttackHit(game, trump, allied, target);
  borderBehavior.onBasicAttackHit(game, trump, eagle, target);
  borderBehavior.onBasicAttackHit(game, trump, nonEnergyAlly, target);
  borderBehavior.onBasicAttackHit(game, trump, enemyAttacker, allied);
  assert.equal(target.energy, 11);
  assert.equal(allied.energy, 3);
  assert.equal(trump.energy, HERO_STATS.startingEnergy + 3);
  assert.equal(game.players[1].ink, 80);
  for (let turn = 0; turn < BORDER.durationTurns; turn++) {
    game.turns.turnNumber += 1;
    borderBehavior.onTurnEnd(game, trump);
  }
  assert.equal(trump.tariffLine, null);
  assert.equal(game.board.visualZones.length, 0);
});

test('Trump paths to a reachable cross-border firing position even when already in normal range', () => {
  const trump = new Troop(HERO_STATS, 0, 250, 200);
  const target = new Troop(EAGLE_STATS, 1, 300, 200);
  const game = {
    abilities: { [BORDER.id]: BORDER },
    board: { width: 420, height: 400, troops: [trump, target], turrets: [], towers: [] },
    isBlockedByTerrain: () => false,
    isPathSegmentClear: () => true,
    movementCostForSegment: (_unit, from, to) => Math.hypot(to.x - from.x, to.y - from.y),
  };
  game.applyHeroHook = (unit, hook, ...args) => borderBehavior[hook]?.(game, unit, ...args);
  trump.game = game;
  trump.tariffLine = {
    start: { x: 180, y: 100 },
    end: { x: 180, y: 300 },
  };

  assert.ok(trump.attackDistanceTo(target) <= trump.attackRange, 'Trump starts in ordinary melee range');
  assert.equal(trump.shouldSeekPreferredAttackPosition(target), true);
  const path = findPath(game, trump, target, true, Infinity, 16);
  const firingPosition = path.at(-1);
  assert.ok(firingPosition, 'pathfinder returns a firing position');
  assert.ok(firingPosition.x < 180, 'preferred firing position is across the border');
  assert.ok(borderBehavior.attackCrossesBorder(firingPosition, target, trump.tariffLine));
  const attackDistance = trump.attackDistanceFrom(target, firingPosition);
  const attackRange = trump.attackRangeAgainst(target, firingPosition);
  assert.ok(attackDistance <= attackRange);
  assert.ok(attackDistance >= attackRange - 24, 'Trump uses most of the extended range to stay farther away');
  assert.equal(trump.x, 250, 'path search does not move Trump while planning');
});

test('Trump deploys two linked eagles and their AC multiplier follows his live energy', () => {
  const trump = new Troop(HERO_STATS, 0, 500, 300);
  const Deployment = DeploymentSystem(class {});
  const game = new Deployment();
  game.board = {
    width: 1200,
    troops: [],
    addTroop(unit) { if (!this.troops.includes(unit)) this.troops.push(unit); },
  };
  game.players = [{ units: [] }, { units: [] }];
  game.resolveDeploymentPushes = () => ({ success: true });
  game.applyHeroHook = () => {};
  passiveBehavior().onDeployed(game, trump);
  const spawned = game.board.troops;
  assert.equal(spawned.length, 2);
  for (const eagle of spawned) {
    assert.equal(eagle.summonedBy, trump);
    assert.equal(eagle.isTrumpEagle, true);
    assert.equal(eagle.acGenerationMultiplier, 1.04);
    assert.equal(eagle.effects.some((effect) => effect.type === 'stun' && effect.remainingTurns === 2), true);
  }
  assert.ok(spawned.every((eagle) => Math.abs(Math.hypot(eagle.x - trump.x, eagle.y - trump.y) - 42) < 1e-8));
  assert.ok(Math.abs(Math.hypot(spawned[0].x - spawned[1].x, spawned[0].y - spawned[1].y) - 42) < 1e-8);
  assert.ok(spawned.every((eagle) => eagle.x > trump.x), 'team Blue faces toward decreasing world X');
  trump.energy = 70;
  assert.ok(Math.abs(spawned[0].acGenerationMultiplier - 1.14) < 1e-9);
});

test('Trump deployment preview includes the two eagle positions in its rear triangle', () => {
  const Deployment = DeploymentSystem(class {});
  const game = new Deployment();
  game.stats = { trump: HERO_STATS, trump_eagle: EAGLE_STATS };
  game.findPlacementPosition = (_team, x, y, stats) => ({
    x, y, radius: game.collisionRadiusForStats(stats),
  });
  const plan = game.getDeploymentPlan({ troopId: 'trump' }, 500, 300, 0);
  assert.equal(plan.previewPositions.length, 3);
  assert.deepEqual(plan.previewPositions.map((position) => position.troopId), ['trump', 'trump_eagle', 'trump_eagle']);
  assert.ok(plan.previewPositions.slice(1).every((eagle) =>
    Math.abs(Math.hypot(eagle.x - 500, eagle.y - 300) - 42) < 1e-8));
  assert.ok(Math.abs(Math.hypot(
    plan.previewPositions[1].x - plan.previewPositions[2].x,
    plan.previewPositions[1].y - plan.previewPositions[2].y,
  ) - 42) < 1e-8);
});

test('David Lisnard cannot target Trump or his eagles while they are airborne', () => {
  const lisnard = new Troop(LISNARD_STATS, 0, 500, 300);
  const trump = new Troop(HERO_STATS, 1, 600, 300);
  const eagle = new Troop(EAGLE_STATS, 1, 642, 300);
  assert.equal(lisnard.canTarget(trump), false);
  assert.equal(lisnard.canTarget(eagle), false);
  trump.addEffect({ id: 'trump-hover-test', type: 'hoovering', remainingTurns: 2 });
  eagle.addEffect({ id: 'eagle-hover-test', type: 'hoovering', remainingTurns: 2 });
  assert.equal(lisnard.canTarget(trump), true);
  assert.equal(lisnard.canTarget(eagle), true);
});

test('Hostile Takeover pays once for and returns the complete squad with discounted skills', () => {
  const trump = new Troop(HERO_STATS, 0, 500, 300);
  trump.energy = 0;
  const sourceStats = {
    id: 'test-squad-hero', name: 'Test Squad', hp: 100, atk: 20, apt: 10, force: 15,
    size: 0.75, movement: 56, initialAC: 0, attackStyle: 'melee', inkCost: 600, squadSize: 3,
    isMinion: false, minionSize: 'small', startingEnergy: 12,
  };
  const squad = Array.from({ length: 3 }, (_, index) => {
    const unit = new Troop(sourceStats, 1, 600 + index * 30, 250);
    unit.squadId = 'enemy-squad';
    unit.addEffect({ id: `old-life-${index}`, type: 'stun', remainingTurns: 3 });
    unit.energy = 40;
    return unit;
  });
  squad[0].hp = 0;
  const temporary = [];
  const blue = {
    ap: 500,
    units: [trump],
    pendingTakeover: null,
      abilityHand: {
      addTemporary(card) { temporary.push(card); },
      removeTemporary(predicate) {
        for (let index = temporary.length - 1; index >= 0; index--)
          if (predicate(temporary[index])) temporary.splice(index, 1);
      },
    },
  };
  const red = { ap: 0, units: [...squad], abilityHand: { addTemporary() {}, removeTemporary() {} } };
  const game = {
    stats: { [sourceStats.id]: sourceStats },
    abilities: {
      trump_everyone_has_a_price: {
        takeoverStatMultiplier: 0.75,
        takeoverChoicePoolSize: 3, takeoverAbilityCount: 2, takeoverAbilityApMultiplier: 0.75,
      },
      trump_hostile_takeover: { id: 'trump_hostile_takeover', troop: 'trump', name: 'Hostile Takeover', apCost: 0, takeoverDeploymentStunTurns: 2 },
      test_skill_three: { id: 'test_skill_three', troop: sourceStats.id, name: 'Three', apCost: 300, acCost: 0 },
      test_skill_one: { id: 'test_skill_one', troop: sourceStats.id, name: 'One', apCost: 100, acCost: 0 },
      test_skill_two: { id: 'test_skill_two', troop: sourceStats.id, name: 'Two', apCost: 200, acCost: 0 },
    },
    players: [blue, red],
    board: {
      troops: [...squad],
      addTroop(unit) { if (!this.troops.includes(unit)) this.troops.push(unit); },
    },
    consumeEnergy(_unit, amount) { trump.energy -= amount; },
    applyHeroHook() {},
    addTroop(unit) {
      this.board.addTroop(unit);
      if (!this.players[unit.team].units.includes(unit)) this.players[unit.team].units.push(unit);
      this.applyHeroHook(unit, 'onDeployed');
    },
    loadDraftedHeroBehavior() {},
    addEvent() {},
  };
  blue.pendingTakeover = {
    heroId: sourceStats.id,
    targetUnit: squad[0],
    squadId: 'enemy-squad',
    squadSize: 3,
    members: squad.map((unit) => ({ unit, x: unit.x, y: unit.y })),
    position: { x: squad[0].x, y: squad[0].y },
    cost: 240,
    expiresAtTurn: 7,
    token: 'test-takeover-token',
  };
  const takeoverCard = {
    abilityId: 'trump_hostile_takeover', choiceOptions: [], temporaryAction: true,
    allowAnyAlliedCaster: true, ownerTeam: 0, takeoverToken: 'test-takeover-token',
  };
  temporary.push(takeoverCard);
  takeoverBehavior.castAbility(game, trump, { id: 'trump_hostile_takeover' }, {
    target: null, card: takeoverCard,
  });
  assert.equal(blue.ap, 260);
  assert.equal(game.board.troops.filter((unit) => unit.borrowedGroupId).length, 3);
  assert.equal(temporary.filter((card) => card.abilityId !== takeoverCard.abilityId).length, 0,
    'skills are selected after the redeemed squad is deployed');
  assert.equal(takeoverCard.choiceOptions.length, 3);
  assert.equal(takeoverCard.choiceMenuAfterCast, true);
  assert.equal(takeoverCard.expiresWithGroupId, 'test-takeover-token');
  const redeemedUnits = game.board.troops.filter((unit) => unit.borrowedGroupId);
  assert.ok(redeemedUnits.every((unit) => unit.maxHp === 75 && unit.stats.atk === 15 && unit.stats.apt === 7.5));
  assert.ok(redeemedUnits.every((unit) => unit.hp === 75 && unit.effects.length === 1 &&
    unit.effects[0].type === 'stun' && unit.effects[0].remainingTurns === 2),
  'redeployed squad members receive the standard two-turn stun');
  assert.ok(redeemedUnits.every((unit) => unit.summonedBy === null && unit.energy === 12));

  takeoverBehavior.castAbility(game, trump, { id: 'trump_hostile_takeover' }, {
    target: { abilityChoice: 'test_skill_one' }, card: takeoverCard,
  });
  assert.equal(takeoverCard.choiceOptions.length, 2, 'the menu advances to the remaining two skills');
  assert.equal(blue.ap, 260, 'choosing skills does not charge the takeover cost again');
  takeoverBehavior.castAbility(game, trump, { id: 'trump_hostile_takeover' }, {
    target: { abilityChoice: 'test_skill_two' }, card: takeoverCard,
  });

  assert.equal(blue.ap, 260, 'the squad card cost is charged once, not once per member');
  assert.equal(game.board.troops.filter((unit) => unit.borrowedGroupId).length, 3);
  assert.ok(game.board.troops.filter((unit) => unit.borrowedGroupId).every((unit) => unit.team === 0));
  const stolenSkills = temporary.filter((card) => card.borrowedGroupId);
  assert.deepEqual(stolenSkills.map((card) => card.apCost), [75, 150]);
  assert.ok(stolenSkills.every((card) => card.apCostOverride === card.apCost));
  assert.ok(stolenSkills.every((card) => card.expiresWithGroupId === 'test-takeover-token'));
  assert.ok(game.board.troops.filter((unit) => unit.borrowedGroupId).every((unit) =>
    unit.borrowedAbilityIds.includes('test_skill_one') && unit.borrowedAbilityIds.includes('test_skill_two')));
  assert.equal(blue.pendingTakeover, null);
});

test('borrowed skill cards are discarded when the last redeemed squad member dies', () => {
  const game = new Game();
  game.phase = 'battle';
  const groupId = 'redeemed-squad-test';
  const members = [0, 1].map((index) => {
    const unit = new Troop({ ...game.stats.rookie, hp: 20 }, 0, 400 + index * 60, 300);
    unit.borrowedGroupId = groupId;
    unit.squadId = groupId;
    game.board.addTroop(unit);
    game.players[0].units.push(unit);
    return unit;
  });
  for (const id of ['rookie_overdrive', 'rocket']) {
    const card = new AbilityCard(game.abilities[id]);
    card.borrowedGroupId = groupId;
    card.expiresWithGroupId = groupId;
    game.players[0].abilityHand.addTemporary(card);
  }

  game.applyDamage(members[0], 100, null, { damageType: 'true' });
  assert.equal(game.players[0].abilityHand.cards.filter((card) => card.expiresWithGroupId === groupId).length, 2,
    'cards remain while another squad member is alive');
  game.applyDamage(members[1], 100, null, { damageType: 'true' });
  assert.equal(game.players[0].abilityHand.cards.some((card) => card.expiresWithGroupId === groupId), false);
});

test('Hostile Takeover costs 40% of Ink, expires in six turns and works after Trump dies', () => {
  const trump = new Troop(HERO_STATS, 0, 100, 100);
  const marked = new Troop({
    id: 'priced-hero', name: 'Priced Hero', hp: 80, atk: 10, apt: 5, force: 5, size: 1,
    movement: 40, initialAC: 0, attackStyle: 'ranged', inkCost: 800,
  }, 1, 200, 100);
  marked.addEffect({
    id: 'trump_everyone_has_a_price-mark', type: 'debuff', remainingTurns: 20,
    takeoverOwnerId: trump.id, takeoverOwnerTeam: 0, originalHeroId: marked.stats.id,
  });
  marked.hp = 0;
  const cards = [];
  const ally = new Troop(HERO_STATS, 0, 100, 100);
  const game = {
    stats: { [marked.stats.id]: marked.stats },
    abilities: {
      trump_everyone_has_a_price: {
        id: 'trump_everyone_has_a_price',
        firstActivationInkFraction: 0.25, secondActivationInkFraction: 0.4,
        secondActivationLifetimeTurns: 6, takeoverChoicePoolSize: 3, takeoverDeploymentStunTurns: 2,
      },
      trump_hostile_takeover: { id: 'trump_hostile_takeover', troop: 'trump', name: 'Hostile Takeover', apCost: 0, takeoverDeploymentStunTurns: 2 },
      priced_skill_one: { id: 'priced_skill_one', troop: 'priced-hero', name: 'One', apCost: 100 },
      priced_skill_two: { id: 'priced_skill_two', troop: 'priced-hero', name: 'Two', apCost: 100 },
      priced_skill_three: { id: 'priced_skill_three', troop: 'priced-hero', name: 'Three', apCost: 100 },
    },
    board: { troops: [trump, marked, ally] },
    turns: { turnNumber: 21 },
    players: [{ ap: 1000, units: [trump, ally], pendingTakeover: null, abilityHand: {
      cards,
      addTemporary(card) { const result = { ...card, temporaryAction: true }; cards.push(result); return result; },
    } }, { units: [marked], abilityHand: { cards: [], addTemporary() {} } }],
    loadDraftedHeroBehavior() {},
    addEvent() {},
  };
  priceBehavior.onHealthDamage(game, marked, marked);
  assert.equal(cards[0].apCost, 320, '800 Ink × 40% is shown as 320 AP');
  assert.equal(cards[0].apCostOverride, 0, 'the custom resolution applies the displayed AP cost once');
  assert.equal(cards[0].allowAnyAlliedCaster, true);
  assert.equal(cards[0].expiresAtTurn, 27);
  assert.equal(cards[0].iconTroopId, 'priced-hero', 'the takeover card displays the marked unit icon');
  priceBehavior.onHealthDamage(game, marked, marked);
  assert.equal(cards.length, 1, 'repeated death hooks never create a duplicate takeover card');
  assert.equal(game.players[0].pendingTakeover.cost, 320);
  assert.equal(takeoverBehavior.getCastCosts(game, trump, { id: 'trump_hostile_takeover' }).apCost, 0);
  assert.equal(priceBehavior.getCastCosts(game, trump, game.abilities.trump_everyone_has_a_price, marked).apCost, 200,
    'the first activation costs 25% of 800 Ink');
  assert.equal(takeoverBehavior.validateAbility(game, ally, { id: 'trump_hostile_takeover' }, null, cards[0]), undefined,
    'an allied troop can cast Hostile Takeover while Trump is dead');
});

test('Everyone Has a Price accepts card-deployed minions and applies its mark to the whole squad', () => {
  const trump = new Troop(HERO_STATS, 0, 100, 100);
  const squad = Array.from({ length: 3 }, (_, index) => {
    const unit = new Troop({
      id: 'card-minion', name: 'Card Minion', hp: 50, atk: 10, apt: 5, force: 5, size: 0.5,
      movement: 40, initialAC: 0, attackStyle: 'melee', range: 20, sight: 100, isMinion: true,
      inkCost: 200,
    }, 1, 200 + index * 30, 100);
    unit.directCardDeployment = true;
    unit.deploymentCardId = 'card-minion';
    unit.squadId = 'red-minion-squad';
    return unit;
  });
  const summon = new Troop(squad[0].stats, 1, 250, 140);
  summon.summonedBy = squad[0];
  summon.squadId = squad[0].squadId;
  const game = {
    board: { troops: [...squad, summon] },
    abilities: { trump_everyone_has_a_price: { firstActivationInkFraction: 0.25, statTheftFraction: 0.1 } },
    players: [{ abilityHand: { addTemporary() {} } }, {}],
    loadDraftedHeroBehavior() {},
    addEvent() {},
  };
  const price = { id: 'trump_everyone_has_a_price', firstActivationInkFraction: 0.25, statTheftFraction: 0.1, duration: 20 };
  assert.equal(priceBehavior.validateAbility(game, trump, price, squad[0]), undefined);
  assert.equal(priceBehavior.validateAbility(game, trump, price, summon).valid, false);

  priceBehavior.castAbility(game, trump, price, { target: squad[1] });
  assert.ok(squad.every((unit) => unit.effects.some((effect) => effect.takeoverOwnerId === trump.id)));
  assert.ok(squad.every((unit) => unit.effects.find((effect) => effect.takeoverOwnerId === trump.id)?.iconUrl),
    'the marked debuff uses the first activation ability icon');
  assert.equal(trump.stats.atk, HERO_STATS.atk + 3, 'Trump steals 10% ATT from every living squad member');
  assert.equal(trump.maxHp, HERO_STATS.hp + 15, 'the current and max HP theft adds to Trump');
  assert.ok(squad.every((unit) => unit.stats.atk === 9 && unit.maxHp === 45 && unit.hp === 45),
    'each living member loses the stolen 10% attributes and HP');
  assert.equal(summon.effects.length, 0, 'secondary summons are excluded from the squad-wide effect');
  const stolenAttack = trump.stats.atk;
  squad.forEach((unit) => { unit.hp = 0; });
  game.stats = { 'card-minion': squad[0].stats };
  game.turns = { turnNumber: 8 };
  game.abilities.trump_hostile_takeover = { id: 'trump_hostile_takeover', troop: 'trump', name: 'Hostile Takeover', apCost: 0 };
  game.players[0].abilityHand.cards = [];
  game.players[0].abilityHand.addTemporary = (card) => game.players[0].abilityHand.cards.push({ ...card, temporaryAction: true });
  game.players[0].pendingTakeover = null;
  priceBehavior.onHealthDamage(game, squad[2], squad[2]);
  assert.equal(game.players[0].abilityHand.cards.length, 1, 'only one purple takeover action is created for the squad');
  assert.equal(trump.stats.atk, stolenAttack, 'Trump retains stolen stats after the marked squad dies');
});

test('Everyone Has a Price redeploys a marked dragon without shield and offers three full-cost dragon skills', () => {
  const trump = new Troop(HERO_STATS, 0, 100, 100);
  const ally = new Troop(HERO_STATS, 0, 150, 100);
  const cards = [];
  const player = {
    ap: 1000, units: [trump, ally], pendingTakeover: null,
    abilityHand: {
      cards,
      addTemporary(card) { const result = { ...card, temporaryAction: true }; cards.push(result); return result; },
      removeTemporary(predicate) {
        for (let index = cards.length - 1; index >= 0; index--) if (predicate(cards[index])) cards.splice(index, 1);
      },
    },
  };
  const game = {
    board: {
      centralHazard: { x: 600, y: 300 }, troops: [trump, ally],
      addTroop(unit) { if (!this.troops.includes(unit)) this.troops.push(unit); },
    },
    players: [player, { huntLevel: 1, recordDragonKill() {}, awardHuntXp() {} }],
    turns: { turnNumber: 40 },
    stats: { trump_dragon: TRUMP_DRAGON_STATS },
    abilities: {
      trump_everyone_has_a_price: {
        id: 'trump_everyone_has_a_price', firstActivationInkFraction: 0.25,
        secondActivationInkFraction: 0.4, secondActivationLifetimeTurns: 6,
        statTheftFraction: 0.1, takeoverStatMultiplier: 0.75, takeoverChoicePoolSize: 3,
        takeoverAbilityCount: 2, takeoverAbilityApMultiplier: 0.75,
        dragonFictionalInkCost: 800, targetArenaStructures: true,
        dragonAbilityIds: TRUMP_DRAGON_ABILITIES.map((ability) => ability.id),
      },
      trump_hostile_takeover: { id: 'trump_hostile_takeover', troop: 'trump', name: 'Hostile Takeover', apCost: 0 },
      ...Object.fromEntries(TRUMP_DRAGON_ABILITIES.map((ability) => [ability.id, ability])),
    },
    loadDraftedHeroBehavior() {},
    applyHeroHook() {},
    addEvent() {},
    addTroop(unit) { this.board.addTroop(unit); player.units.push(unit); },
  };
  const dragon = new NeutralDragon(game, 0);
  game.neutralDragon = dragon;
  const dragonTarget = dragon.targetFor(0);
  const data = game.abilities.trump_everyone_has_a_price;
  assert.equal(priceBehavior.validateAbility(game, trump, data, dragonTarget), undefined);
  assert.equal(priceBehavior.getCastCosts(game, trump, data, dragonTarget).apCost, 200);
  assert.equal(data.targetArenaStructures, true, 'the generic unit-target resolver permits the neutral dragon proxy');
  assert.equal(abilityCanSelectArenaTargets(data), true, 'the UI must expose arena/dragon targets for this non-damaging marked-target skill');
  assert.equal(abilityCanSelectArenaTargets({ targeting: 'unit', targetTeam: 'enemy' }), false);
  assert.equal(priceBehavior.validateAbility(game, trump, data, { stats: { isNeutralMonster: true } }).valid, false,
    'other jungle monsters are excluded');
  priceBehavior.castAbility(game, trump, data, { target: dragonTarget });
  assert.equal(dragon.bars[0].maxHp, TRUMP_DRAGON_STATS.hp * 0.9, 'the targeted dragon health bar loses 10% max HP');
  assert.equal(dragon.bars[0].hp, TRUMP_DRAGON_STATS.hp * 0.9, 'the targeted dragon health bar loses 10% current HP');
  dragon.onDefeated(dragon);
  const action = cards.find((card) => card.abilityId === 'trump_hostile_takeover');
  assert.equal(action.apCost, 320);
  assert.equal(action.expiresAtTurn, 46);
  takeoverBehavior.castAbility(game, ally, game.abilities.trump_hostile_takeover, { card: action, target: null });
  const returnedDragon = game.board.troops.find((unit) => unit.isTrumpRedeemedDragon);
  assert.ok(returnedDragon);
  assert.equal(returnedDragon.effects.length, 0, 'the redeemed dragon has no neutral shield');
  assert.deepEqual(action.choiceOptions.map((option) => option.value), TRUMP_DRAGON_ABILITIES.map((ability) => ability.id));
  takeoverBehavior.castAbility(game, ally, game.abilities.trump_hostile_takeover, {
    card: action, target: { abilityChoice: 'trump_dragon_shield' },
  });
  takeoverBehavior.castAbility(game, ally, game.abilities.trump_hostile_takeover, {
    card: action, target: { abilityChoice: 'trump_dragon_breath' },
  });
  assert.deepEqual(cards.filter((card) => card.borrowedGroupId).map((card) => card.apCost).sort((a, b) => a - b), [200, 400]);
});

test('ordinary card deployment marks troop origins for ability eligibility', () => {
  const Deployment = DeploymentSystem(class {});
  const game = new Deployment();
  const stats = {
    id: 'direct-minion', name: 'Direct Minion', hp: 40, atk: 10, apt: 5, force: 5, size: 0.5,
    movement: 40, initialAC: 0, attackStyle: 'melee', range: 20, sight: 100, isMinion: true,
    inkCost: 100,
  };
  const player = {
    team: 0, ink: 200, units: [],
    academyProgress() { return { upgradeIds: [] }; },
    heroHand: { play() {} },
    consumeDeploymentEffects() { return []; },
  };
  game.phase = 'battle';
  game.winner = null;
  game.players = [player, { team: 1, units: [] }];
  game.activePlayer = () => player;
  game.stats = { [stats.id]: stats };
  game.board = {
    width: 500, troops: [],
    addTroop(unit) { if (!this.troops.includes(unit)) this.troops.push(unit); },
  };
  game.getDeploymentPlan = (_card, x, y) => ({ valid: true, positions: [{ x, y }] });
  game.planDeploymentPushes = () => ({ success: true, positions: new Map() });
  game.history = { deployment() {} };
  game.applyHeroHook = () => {};

  assert.equal(game.deploy({ troopId: stats.id, inkCost: stats.inkCost }, 100, 100), true);
  assert.equal(game.board.troops[0].directCardDeployment, true);
  assert.equal(game.board.troops[0].deploymentCardId, stats.id);
});
