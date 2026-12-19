import test from 'node:test';
import assert from 'node:assert/strict';
import { Troop } from '../combat/units/troop.js';
import { JungleCamp } from '../jungle/minor_monsters/camp.js';
import { JUNGLE_MONSTERS_BY_ID } from '../stats/monsters/index.js';
import { applyJungleKillerBuff, grantJungleReward, rewardMonsterKill } from '../jungle/rewards.js';
import { Player } from '../resources/player.js';
import eternalWaitingBehavior from '../jungle/minor_monsters/eternal_waiting.js';
import ledgerBehavior from '../jungle/minor_monsters/ledger_of_love.js';
import fortifiedHeartBehavior from '../jungle/minor_monsters/fortified_heart.js';
import fadingPassionBehavior from '../jungle/minor_monsters/fading_passion.js';
import { DamageResolutionSystem } from '../combat/damage_resolution.js';
import { GAME_PARAMS } from '../stats/constants/index.js';
import { JungleWanderers } from '../jungle/minor_monsters/wanderers.js';
import { jungleCampPositions } from '../jungle/spawn.js';
import amnesty from '../stats/monsters/wandering_amnesty.js';
import catharsis from '../stats/monsters/wandering_catharsis.js';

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

test('four jungle camps sit along the walls midway between each side’s inner and outer turrets', () => {
  const { width, height, innerTurretDepthFromEdge, outerTurretDepthFromEdge } = GAME_PARAMS.arena;
  const expectedDepth = (innerTurretDepthFromEdge + outerTurretDepthFromEdge) / 2;
  assert.equal(GAME_PARAMS.jungle.campCount, 4);
  assert.deepEqual(jungleCampPositions({ width, height }, GAME_PARAMS.jungle.campCount), [
    { x: expectedDepth, y: GAME_PARAMS.jungle.campWallInset },
    { x: width - expectedDepth, y: GAME_PARAMS.jungle.campWallInset },
    { x: expectedDepth, y: height - GAME_PARAMS.jungle.campWallInset },
    { x: width - expectedDepth, y: height - GAME_PARAMS.jungle.campWallInset },
  ]);
});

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

test('Sanctuary entry cleanses only existing controls and reduces longer control durations', () => {
  const ally = makeTroop(0);
  ally.effects = [
    { type: 'stun', remainingTurns: 2 },
    { type: 'confused', remainingTurns: 5 },
    { type: 'bleed', remainingTurns: 4 },
  ];
  let expired = 0;
  const game = { applyHeroHook() { expired += 1; } };
  const system = new JungleWanderers(game);
  system.reduceControlEffects(ally, amnesty.rewardZone.controlDurationReduction);
  assert.deepEqual(ally.effects.map((effect) => [effect.type, effect.remainingTurns]), [
    ['confused', 3], ['bleed', 4],
  ]);
  assert.equal(expired, 1);
});

test('enemy stats reflect negative flat penetration and percent defenses while inside reward zones', () => {
  const enemy = makeTroop(1, { flatArmorPen: 12, flatMagicPen: 5, armor: 100, magicResist: 100 });
  enemy.game = {
    junglePenetrationPenaltyFor(_unit, attribute) {
      return attribute === 'flatArmorPenetrationReduction' ? 18 : 18;
    },
    jungleRewardDefenseMultiplierFor() { return 0.78; },
  };
  assert.equal(enemy.flatArmorPen, -6);
  assert.equal(enemy.flatMagicPen, -13);
  assert.equal(enemy.armor, 78);
  assert.equal(enemy.magicResist, 78);
});

test('Festival entry blast scales with entrant deployment cost and triggers once per ally per zone', () => {
  const dealt = [];
  const game = {
    turns: { turnNumber: 1 },
    board: { troops: [], turrets: [], towers: [], areaEffects: [] },
    addEvent() {},
    applyDamage(target, amount) { dealt.push({ target, amount }); target.hp -= amount; },
    moveAutomatically() { return []; },
  };
  const system = new JungleWanderers(game);
  const fairy = { x: 300, y: 300, stats: catharsis };
  const killer = makeTroop(0, { inkCost: 600 });
  const allies = Array.from({ length: 3 }, (_, index) => {
    const unit = makeTroop(0, { inkCost: 600, squadSize: 3 });
    unit.squadId = 'three-member-squad';
    unit.x = 300 + index;
    unit.y = 300;
    return unit;
  });
  const enemy = makeTroop(1);
  enemy.x = 320; enemy.y = 300;
  game.board.troops.push(...allies, enemy);
  const zone = system.createWandererRewardZone(fairy, killer);
  system.updateRewardZones();
  allies[0].x = 500;
  system.updateRewardZones();
  allies[0].x = 300;
  system.updateRewardZones();
  assert.equal(dealt.length, 3);
  assert.ok(dealt.every((hit) => hit.target === enemy && hit.amount === 8));
  assert.ok(allies.every((ally) => zone.triggeredUnitIds.has(ally.id)));
  assert.equal(zone.radius, GAME_PARAMS.arena.tileSize * 3);
});

test('a displaced fairy routes back to its scheduled point on the inscribed ellipse', () => {
  const game = {
    board: {
      width: GAME_PARAMS.arena.width,
      height: GAME_PARAMS.arena.height,
      troops: [], areaEffects: [], towers: [],
      turrets: [
        { team: 0, hp: 100, x: 200, y: 154 }, { team: 0, hp: 100, x: 200, y: 462 },
        { team: 1, hp: 100, x: 1312, y: 154 }, { team: 1, hp: 100, x: 1312, y: 462 },
      ],
      addTroop(unit) { this.troops.push(unit); },
    },
    turns: { turnNumber: 1 },
    addEvent() {},
    moveAutomatically(_unit, target) { this.lastOrbitTarget = target; return []; },
  };
  const system = new JungleWanderers(game);
  system.spawn();
  const fairy = system.aliveCreatures[0];
  assert.equal(fairy.stunned, false);
  assert.equal(fairy.stats.hp, 344.6);
  const orbit = system.orbitFor(fairy);
  fairy.wanderer.targetPhase = Math.PI / 2;
  const scheduledPoint = system.pointOnOrbit(orbit, fairy.wanderer.targetPhase);
  fairy.x = scheduledPoint.x + 80;
  fairy.y = scheduledPoint.y;
  system.move(fairy);
  assert.ok(Math.abs(game.lastOrbitTarget.x - scheduledPoint.x) < 1e-8);
  assert.ok(Math.abs(game.lastOrbitTarget.y - scheduledPoint.y) < 1e-8);
  assert.equal(orbit.center.x, GAME_PARAMS.arena.width / 2);
  assert.equal(orbit.center.y, GAME_PARAMS.arena.height / 2);
});

test('a respawn on an unchanged track uses the opposite phase from the death point', () => {
  const game = {
    board: {
      width: GAME_PARAMS.arena.width, height: GAME_PARAMS.arena.height,
      troops: [], areaEffects: [], towers: [],
      turrets: [
        { team: 0, hp: 100, x: 200, y: 154 }, { team: 0, hp: 100, x: 200, y: 462 },
        { team: 1, hp: 100, x: 1312, y: 154 }, { team: 1, hp: 100, x: 1312, y: 462 },
      ],
      addTroop(unit) { this.troops.push(unit); },
    },
    turns: { turnNumber: 1 }, addEvent() {}, moveAutomatically() { return []; },
  };
  const system = new JungleWanderers(game);
  system.spawn();
  const fairy = system.creatures[0];
  const orbit = system.orbitFor(fairy);
  fairy.wanderer.targetPhase = 0;
  fairy.wanderer.deathPosition = system.pointOnOrbit(orbit, 0);
  fairy.wanderer.deathTrajectory = orbit;
  const opposite = system.pointOnOrbit(orbit, Math.PI);
  const respawn = system.pointOnOrbit(orbit, system.respawnPhase(fairy));
  assert.ok(Math.hypot(respawn.x - opposite.x, respawn.y - opposite.y) < 0.1);
});

test('each fairy respawns independently at the point farthest from its death on the current orbit', () => {
  const game = {
    board: {
      width: GAME_PARAMS.arena.width, height: GAME_PARAMS.arena.height,
      troops: [], areaEffects: [], towers: [],
      turrets: [
        { team: 0, hp: 100, x: 200, y: 154 }, { team: 0, hp: 100, x: 200, y: 462 },
        { team: 1, hp: 100, x: 1312, y: 154 }, { team: 1, hp: 100, x: 1312, y: 462 },
      ],
      addTroop(unit) { this.troops.push(unit); },
    },
    turns: { turnNumber: 1 },
    addEvent() {},
    moveAutomatically() { return []; },
  };
  const system = new JungleWanderers(game);
  system.spawn();
  const dead = system.creatures[0];
  const other = system.creatures[1];
  const deathPosition = { x: 400, y: 250 };
  dead.x = deathPosition.x;
  dead.y = deathPosition.y;
  dead.hp = 0;
  system.onDeath(dead, makeTroop(0));
  game.board.turrets[2].hp = 0;
  game.turns.turnNumber += GAME_PARAMS.jungle.fairyRespawnDelayTurns;
  const expected = system.farthestPointFrom(deathPosition, dead);
  system.tick();
  assert.notEqual(system.creatures[0].id, dead.id);
  assert.equal(system.creatures[1], other);
  assert.ok(Math.abs(system.creatures[0].x - system.pointOnOrbit(system.orbitFor(system.creatures[0]), expected.phase).x) < 1e-8);
  assert.ok(Math.abs(system.creatures[0].y - system.pointOnOrbit(system.orbitFor(system.creatures[0]), expected.phase).y) < 1e-8);
});

test('Eternal Waiting queues a movement buff for the next hero deployment', () => {
  const { camp } = spawnCampFor('eternal_waiting');
  const killer = makeTroop();
  const player = new Player(0);
  const buff = JUNGLE_MONSTERS_BY_ID.eternal_waiting.killerBuff;
  rewardMonsterKill(camp, killer, player, { ...JUNGLE_MONSTERS_BY_ID.eternal_waiting, killerBuff: buff });
  assert.equal(killer.effects.some((effect) => effect.type === 'move-speed'), false);
  assert.deepEqual(player.consumeDeploymentEffects('another-hero'), []);
  const [effect] = player.consumeDeploymentEffects(killer.stats.id);
  assert.equal(effect.type, 'move-speed');
  assert.equal(effect.multiplier, 1.3);
  assert.equal(effect.remainingTurns, 6);
  const deployedSquad = [makeTroop(), makeTroop()];
  for (const member of deployedSquad) member.addEffect({ ...effect, id: `${effect.id}-${member.id}` });
  assert.deepEqual(deployedSquad.map((member) => member.skillStatMultiplier('movement')), [1.3, 1.3]);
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
