import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import createEliBehavior from '../heroes/eli/main.js';
import swarmBehavior from '../heroes/eli/abilities/eli_nuee_de_tourment.js';
import golemBehavior from '../heroes/eli/abilities/eli_chef_oeuvre.js';
import { TROOPS } from '../stats/troops.js';
import { ABILITIES } from '../stats/abilities.js';

function makeGame() {
  const game = new Game();
  game.phase = 'battle';
  game.winner = null;
  game.heroBehaviors.set('eli', createEliBehavior());
  game.addTroop = (troop) => {
    game.board.addTroop(troop);
    const player = game.players[troop.team];
    if (player && !player.units.includes(troop)) player.units.push(troop);
    return troop;
  };
  return game;
}

function deployEli(game, x = 420, y = 250) {
  const eli = new Troop(game.stats.eli, 0, x, y);
  eli.stunned = false;
  game.board.addTroop(eli);
  game.players[0].units.push(eli);
  return eli;
}

test('Eli replaces the placeholder with three independently registered skill cards', () => {
  assert.ok(TROOPS.some((troop) => troop.id === 'eli' && troop.name === 'Eli' && !troop.placeholder));
  assert.deepEqual(ABILITIES.filter((ability) => ability.troop === 'eli').map((ability) => ability.id), [
    'eli_nuee_de_tourment', 'eli_bouclier_recycle', 'eli_chef_oeuvre',
  ]);
});

test('Eli basic action works without a target and spawns three dolls at the energy threshold', () => {
  const game = makeGame();
  const eli = deployEli(game);
  eli.ac = eli.stats.attackCost;
  eli.energy = 81;

  assert.equal(game.attack(eli), 0);
  assert.equal(eli.energy, 0);
  assert.equal(eli.ac, 0);
  assert.equal(game.board.troops.filter((unit) => unit.eliDoll && unit.summonedBy === eli).length, 3);
  assert.deepEqual(game.board.troops.filter((unit) => unit.eliDoll).map((unit) => unit.stats.size), [0.5, 0.5, 0.5]);
});

test('Eli deployment grants only allied arena turrets range and true-damage conversion', () => {
  const game = makeGame();
  const eli = deployEli(game);
  game.applyHeroHook(eli, 'onDeployed');
  const allied = game.board.turrets.filter((turret) => turret.team === eli.team);
  const enemies = game.board.turrets.filter((turret) => turret.team !== eli.team);

  assert.ok(allied.length > 0);
  assert.ok(allied.every((turret) => turret.effects.some((effect) => effect.type === 'attack-range' && effect.multiplier === 1.2)));
  assert.ok(allied.every((turret) => turret.effects.some((effect) => effect.type === 'basic-attack-damage-type' && effect.damageType === 'true')));
  assert.ok(enemies.every((turret) => !turret.effects.some((effect) => effect.sourceUnit === eli)));
});

test('Bouclier recyclé lowers armor and grants Eli a shield for nearby allied summon damage', () => {
  const game = makeGame();
  const eli = deployEli(game);
  const target = new Troop({
    id: 'eli-test-target', name: 'Target', hp: 100, force: 10, atk: 10, apt: 10,
    armor: 100, magicResist: 0, size: 1, range: 20, sight: 100,
    attackStyle: 'melee', attackCost: 10, initialAC: 10, movement: 20,
    attackTypes: ['ground'], basicAttack: { damageType: 'physical', scaling: { atk: 1 } },
  }, 1, 455, 250);
  game.board.addTroop(target);
  eli.addEffect({ id: 'eli-recycle-active-test', type: 'eli-recycle-active', remainingTurns: 8 });
  const doll = { team: eli.team, summonedBy: eli };

  game.notifyHeroHooks('onAttacked', target, doll, 20, {});

  assert.equal(target.armor, 95);
  assert.equal(eli.effects.filter((effect) => effect.type === 'shield').reduce((sum, effect) => sum + effect.remainingAmount, 0), 15);
});

test('Nuée de tourment ticks through the shared damage pipeline and propagates after four hits', () => {
  const game = makeGame();
  const eli = deployEli(game);
  const enemyStats = {
    id: 'eli-swarm-target', name: 'Swarm Target', hp: 200, force: 10, atk: 10, apt: 10,
    armor: 0, magicResist: 0, size: 1, range: 20, sight: 100,
    attackStyle: 'melee', attackCost: 10, initialAC: 10, movement: 20,
    attackTypes: ['ground'], basicAttack: { damageType: 'physical', scaling: { atk: 1 } },
  };
  const carrier = new Troop(enemyStats, 1, 520, 250);
  const nearby = new Troop({ ...enemyStats, id: 'eli-swarm-nearby', name: 'Nearby Target' }, 1, 545, 250);
  game.board.addTroop(carrier);
  game.board.addTroop(nearby);
  const data = game.abilities.eli_nuee_de_tourment;
  swarmBehavior.castAbility(game, eli, data, { target: carrier, actionId: 'test-swarm' });
  const carrierSwarm = carrier.effects.find((effect) => effect.type === 'eli-swarm');
  assert.equal(carrierSwarm.visual.type, 'insect-swarm');
  assert.equal(carrierSwarm.visual.radius, data.radius);

  for (let turn = 1; turn <= 4; turn++) {
    game.turns.turnNumber = turn;
    swarmBehavior.onTurnEnd(game, eli);
  }

  assert.ok(carrier.hp < 200);
  assert.ok(nearby.hp < 200);
  const propagatedSwarm = nearby.effects.find((effect) => effect.type === 'eli-swarm' && effect.sourceUnit === eli);
  assert.ok(propagatedSwarm);
  assert.equal(propagatedSwarm.visual.type, 'insect-swarm');
  assert.equal(propagatedSwarm.visual.radius, data.radius);
});

test('Chef d’œuvre suprême creates a mobile building and periodically spawns dolls', () => {
  const game = makeGame();
  const eli = deployEli(game);
  const data = game.abilities.eli_chef_oeuvre;
  golemBehavior.castAbility(game, eli, data, { x: 520, y: 250 });
  const golem = game.board.troops.find((unit) => unit.eliGolem && unit.summonedBy === eli);

  assert.equal(golem.stats.isBuilding, true);
  assert.equal(golem.stats.mobileBuilding, true);
  assert.equal(golem.eliGolemAnchor != null, true);
  assert.equal(Math.round(Math.hypot(golem.x - golem.eliGolemAnchor.x, golem.y - golem.eliGolemAnchor.y), 0), 36);
  for (let turn = 0; turn < 4; turn++) golemBehavior.onTurnEnd(game, golem);
  assert.equal(game.board.troops.filter((unit) => unit.eliDoll && unit.summonedBy === eli).length, 1);
});
