import test from 'node:test';
import assert from 'node:assert/strict';
import { Troop } from '../combat/units/troop.js';
import { JungleCamp } from '../jungle/minor_monsters/camp.js';
import { JUNGLE_MONSTERS_BY_ID } from '../stats/monsters/index.js';
import { applyJungleKillerBuff, grantJungleReward, tickJungleInactivityBuffs } from '../jungle/rewards.js';
import eternalWaitingBehavior from '../jungle/minor_monsters/eternal_waiting.js';
import ledgerBehavior from '../jungle/minor_monsters/ledger_of_love.js';
import fortifiedHeartBehavior from '../jungle/minor_monsters/fortified_heart.js';
import fadingPassionBehavior from '../jungle/minor_monsters/fading_passion.js';
import { DamageResolutionSystem } from '../combat/damage_resolution.js';
import { GAME_PARAMS } from '../stats/constants/index.js';

function makeTroop(team = 0, stats = {}) {
  return new Troop({
    id: 'test-hero', name: 'Test Hero', attackStyle: 'melee', movementType: 'ground',
    attackTypes: ['ground', 'air'], hp: 100, atk: 10, apt: 10, force: 10,
    armor: 0, magicResist: 0, movement: 100, range: 20, attackCost: 10,
    initialAC: 10, acPerTurn: 10, size: 1, tenacity: 0, criticalChance: 0, criticalDamage: 0,
    basicAttack: { damageType: 'physical', scaling: { atk: 1 } }, isMinion: false, isBuilding: false,
    ...stats,
  }, team, 500, 300);
}

function makePlayer(team = 0) {
  return {
    team, ap: 0, ink: 0, huntXp: 0, units: [],
    awardHuntXp(amount) { this.huntXp += amount; },
  };
}

function makeGame() {
  const game = {
    turns: { turnNumber: 1 }, players: [makePlayer(0), makePlayer(1)], events: [],
    board: {
      width: GAME_PARAMS.arena.width, height: GAME_PARAMS.arena.height, troops: [],
      addTroop(unit) { this.troops.push(unit); },
    },
    addEvent(message, team = null) { this.events.push({ message, team }); },
    spendAC(unit, amount) { unit.ac -= amount; },
    startBasicAttackAnimation() {},
    applyDamage(target, amount) { target.hp -= amount; return amount; },
    isBlockedByTerrain() { return false; },
  };
  return game;
}

function spawnCampFor(id) {
  const game = makeGame();
  const originalRandom = Math.random;
  Math.random = () => (Object.keys(JUNGLE_MONSTERS_BY_ID).indexOf(id) + 0.01) / 9;
  try {
    const camp = new JungleCamp(game, 0, { x: 500, y: 300 });
    camp.spawn();
    assert.equal(camp.archetype.id, id);
    return { game, camp };
  } finally {
    Math.random = originalRandom;
  }
}

test('Authenticity stacks additively and cap at four', () => {
  const hero = makeTroop();
  const config = JUNGLE_MONSTERS_BY_ID.four_idealizations.killerBuff;
  for (let count = 0; count < 6; count++)
    applyJungleKillerBuff(hero, config, `jungle-authenticity-${hero.id}`, 1);
  const buff = hero.effects.find((effect) => effect.id === `jungle-authenticity-${hero.id}`);
  assert.equal(buff.stacks, 4);
  assert.equal(hero.skillStatMultiplier('atk'), 1.08);
  assert.equal(hero.skillStatMultiplier('apt'), 1.08);
  assert.ok(Math.abs(hero.skillStatMultiplier('force') - 1.16) < 1e-9);
});

test('Eternal Waiting virtue activates after two quiet turns and resets after combat', () => {
  const hero = makeTroop();
  const game = makeGame();
  game.players[0].units.push(hero);
  const buff = JUNGLE_MONSTERS_BY_ID.eternal_waiting.killerBuff;
  applyJungleKillerBuff(hero, buff, 'waiting-virtue');
  hero.jungleLastCombatTurn = 1;
  tickJungleInactivityBuffs(game, 0);
  assert.equal(hero.effects[0].idleTurns, 0);
  game.turns.turnNumber = 2;
  tickJungleInactivityBuffs(game, 0);
  assert.equal(hero.effects[0].active, false);
  game.turns.turnNumber = 3;
  tickJungleInactivityBuffs(game, 0);
  assert.equal(hero.effects[0].active, true);
  assert.equal(hero.acGenerationMultiplier, 1.2);
  assert.equal(hero.skillStatMultiplier('movement'), 1.2);
  hero.jungleLastCombatTurn = 4;
  game.turns.turnNumber = 4;
  tickJungleInactivityBuffs(game, 0);
  assert.equal(hero.effects[0].active, false);
  assert.equal(hero.acGenerationMultiplier, 1);
});

test('Eternal Waiting hit debuffs refresh without adding stacks', () => {
  const { camp } = spawnCampFor('eternal_waiting');
  const target = makeTroop();
  eternalWaitingBehavior.afterHit({ target, camp });
  eternalWaitingBehavior.afterHit({ target, camp });
  const movement = target.effects.find((effect) => effect.id === `eternal-waiting-${camp.id}`);
  assert.equal(movement.stacks, 1);
  assert.equal(movement.remainingTurns, 2);
});

test('Jungle AP rewards credit only the shared player pool and respect its cap', () => {
  const player = makePlayer();
  player.ap = GAME_PARAMS.economy.maxAP - 10;
  grantJungleReward(player, { ap: 100, teamXp: 50 });
  assert.equal(player.ap, GAME_PARAMS.economy.maxAP);
  assert.equal(player.huntXp, 50);
  assert.equal(Object.hasOwn(player, 'championAp'), false);
});

test('Inseparable members share health and grant the camp reward exactly once', () => {
  const { camp, game } = spawnCampFor('inseparable');
  const [first, second] = camp.aliveMonsters;
  first.takeDamage(10);
  assert.equal(second.hp, first.hp);
  assert.equal(first.maxHp, second.maxHp);
  first.hp = 0;
  const killer = makeTroop();
  game.players[0].units.push(killer);
  camp.onMonsterKilled(first, killer);
  camp.onMonsterKilled(second, killer);
  assert.equal(camp.rewardGranted, true);
  assert.equal(game.players[0].huntXp, 200);
  assert.equal(killer.effects.filter((effect) => effect.type === 'defense').length, 1);
});

test('Inseparable chains one non-recursive hit to only one nearby enemy', () => {
  const { camp, game } = spawnCampFor('inseparable');
  const [monster] = camp.aliveMonsters;
  monster.ac = monster.stats.attackCost;
  const primary = makeTroop(0, { hp: 500, size: 0.5 });
  primary.x = 500; primary.y = 300; primary.team = 0;
  const chained = makeTroop(0, { hp: 500, size: 0.5 });
  chained.x = 540; chained.y = 300; chained.team = 0;
  const beyondChain = makeTroop(0, { hp: 500, size: 0.5 });
  beyondChain.x = 620; beyondChain.y = 300; beyondChain.team = 0;
  game.board.troops.push(primary, chained, beyondChain);
  const result = camp.attack(monster, primary);
  assert.ok(result > 0);
  assert.ok(primary.hp < 500);
  assert.ok(chained.hp < 500);
  assert.equal(beyondChain.hp, 500);
});

test('Fortified Heart alternates its physical cannon and magic pulse profiles', () => {
  const { camp } = spawnCampFor('fortified_heart');
  const [monster] = camp.aliveMonsters;
  assert.equal(fortifiedHeartBehavior.attackProfile({ monster }).damageType, 'physical');
  monster.campAttackIndex += 1;
  assert.equal(fortifiedHeartBehavior.attackProfile({ monster }).damageType, 'magic');
});

test('Fading Passion attack decay resets when calm and cadence resets on focus change or control', () => {
  const { camp } = spawnCampFor('fading_passion');
  const [monster] = camp.aliveMonsters;
  monster.damageDecayCount = 8;
  monster.consecutiveAttackTarget = {};
  monster.consecutiveTargetAttacks = 4;
  fadingPassionBehavior.onControl({ monster });
  assert.equal(monster.consecutiveTargetAttacks, 0);
  fadingPassionBehavior.afterAttack({ monster, target: {} });
  assert.equal(monster.consecutiveTargetAttacks, 1);
  fadingPassionBehavior.onFocusChanged({ monster, previous: {}, target: {} });
  assert.equal(monster.consecutiveTargetAttacks, 0);
  fadingPassionBehavior.onCalm({ monster });
  assert.equal(monster.damageDecayCount, 0);
});

test('Bonus Notification Letters do not receive kill rewards', () => {
  const { camp, game } = spawnCampFor('thousand_notifications');
  const original = camp.aliveOriginalMonsters[0];
  const bonusBefore = game.players[0].ink;
  camp.spawnBonusLetter(original);
  const bonus = camp.monsters.find((unit) => unit.isBonusLetter);
  bonus.hp = 0;
  camp.onMonsterKilled(bonus, makeTroop());
  assert.equal(game.players[0].ink, bonusBefore);
  assert.equal(game.players[0].huntXp, 0);
  original.hp = 0;
  const killer = makeTroop();
  camp.onMonsterKilled(original, killer);
  assert.equal(game.players[0].ink, 30);
  assert.equal(killer.effects.find((effect) => effect.type === 'jungle-tenacity').amount, 5);
});

test('Ledger records AP once and refunds its remaining reserve to the killer team once', () => {
  const { camp, game } = spawnCampFor('ledger_of_love');
  const nearbyHero = makeTroop(1);
  game.board.troops.push(nearbyHero);
  camp.recordApSpent(1, 400);
  assert.equal(camp.apStored, 100);
  game.players[1].ap = 40;
  const killer = makeTroop(1);
  camp.aliveOriginalMonsters[0].hp = 0;
  camp.onMonsterKilled(camp.monsters[0], killer);
  camp.onMonsterKilled(camp.monsters[0], killer);
  assert.equal(game.players[1].ap, 140);
  assert.equal(game.players[0].ap, 0);
  assert.equal(camp.apStored, 0);
  assert.equal(camp.apRefunded, true);
  assert.equal(ledgerBehavior.attackBonus({ camp }), 0);
});

test('Selflessness triggers a local max-HP heal when its holder dies, only once', () => {
  const holder = makeTroop(0);
  const ally = makeTroop(0);
  ally.x = holder.x + 20;
  ally.hp = 50;
  const outOfRange = makeTroop(0);
  outOfRange.x = holder.x + 100;
  applyJungleKillerBuff(holder, JUNGLE_MONSTERS_BY_ID.insatiable.killerBuff, 'selflessness');
  const context = new (DamageResolutionSystem(class {}))();
  context.board = { troops: [holder, ally, outOfRange] };
  context.applyHealing = (target, amount) => { target.hp += amount; return amount; };
  holder.hp = 0;
  context.resolveJungleDeathHeal(holder);
  context.resolveJungleDeathHeal(holder);
  assert.equal(ally.hp, 60);
  assert.equal(outOfRange.hp, 100);
});
