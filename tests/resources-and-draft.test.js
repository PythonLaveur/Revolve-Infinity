import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_PARAMS } from '../stats/constants/index.js';
import { Player, RESOURCE_STATS } from '../resources/player.js';
import { Deck } from '../resources/cards/deck.js';
import { Hand } from '../resources/cards/hand.js';
import { Draft } from '../menu/draft.js';
import { ACADEMY_LEVEL_COSTS, applyAcademyUpgrades } from '../academy/academy.js';

test('economy starts and generates configured Ink/AP, both respecting their caps', () => {
  const player = new Player(0);
  assert.equal(player.ink, 1200);
  assert.equal(player.ap, 200);
  player.generate();
  assert.equal(player.ink, 1300);
  assert.equal(player.ap, 300);
  player.ink = GAME_PARAMS.economy.maxInk - 10;
  player.ap = GAME_PARAMS.economy.maxAP - 10;
  player.generate();
  assert.equal(player.ink, GAME_PARAMS.economy.maxInk);
  assert.equal(player.ap, GAME_PARAMS.economy.maxAP);
});

test('Hunting Strategy clamps and snaps requests, charging per half-step', () => {
  const player = new Player(0);
  assert.equal(player.huntLevel, 0);
  player.ap = 100;
  assert.deepEqual(player.setHuntLevel(0.74), { success: true, level: 0.5, cost: 25 });
  assert.equal(player.ap, 75);
  assert.deepEqual(player.setHuntLevel(-9), { success: true, level: 0, cost: 25 });
  player.ap = 0;
  assert.deepEqual(player.setHuntLevel(2), { success: false, level: 2, cost: 100 });
  assert.equal(player.huntLevel, 0);
  assert.deepEqual(RESOURCE_STATS.hunt, { min: 0, max: 2, step: 0.5, startingValue: 0, apPerStep: 25 });
});

test('the draft timeout always removes the first available hero and completes 7 picks per team', () => {
  const ids = Array.from({ length: 18 }, (_, index) => `hero-${index}`);
  const picked = [[], []];
  const draft = new Draft(ids, { onPick: (team, id) => picked[team].push(id) });
  while (!draft.complete) draft.tick(draft.remainingSeconds);
  assert.equal(draft.banned.length, 4);
  assert.equal(picked[0].length, GAME_PARAMS.teamSize);
  assert.equal(picked[1].length, GAME_PARAMS.teamSize);
  assert.equal(new Set([...draft.banned, ...picked[0], ...picked[1]]).size, ids.length);
  assert.deepEqual(draft.banned, ids.slice(0, 4));
});

test('played cards draw a replacement before recycling to the back of their own deck', () => {
  const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c' };
  const deck = new Deck([a, b, c]);
  deck.cards = [a, b, c];
  const hand = new Hand(deck, 2);
  assert.deepEqual(hand.cards, [a, b]);
  assert.equal(hand.play(a), true);
  assert.deepEqual(hand.cards, [b, c]);
  assert.deepEqual(deck.cards, [a]);
  assert.equal(deck.peek(), a);
});

test('Academy purchases are one-time, level-costed and change future deployment stats', () => {
  const player = new Player(0);
  player.heroDeck.cards = [{ troopId: 'rookie' }];
  player.huntXp = 2000;
  assert.deepEqual(ACADEMY_LEVEL_COSTS, [600, 780, 960, 1200]);
  assert.deepEqual(player.purchaseAcademyUpgrade('rookie', 'arcane-conduit'), {
    success: true, cost: 600, level: 2,
  });
  assert.deepEqual(player.purchaseAcademyUpgrade('rookie', 'arcane-conduit'), { success: false, reason: 'owned' });
  assert.equal(player.huntXp, 1400);
  const upgraded = applyAcademyUpgrades({ apt: 100, movement: 200 }, ['arcane-conduit']);
  assert.ok(Math.abs(upgraded.apt - 110) < 1e-9);
  assert.ok(Math.abs(upgraded.movement - 210) < 1e-9);
});
