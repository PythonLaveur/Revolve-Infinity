import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import createClaireBehavior from '../heroes/claire/main.js';
import surpressionBehavior from '../heroes/claire/abilities/claire_surpression.js';
import tornadoBehavior from '../heroes/claire/abilities/claire_danse_tornade.js';
import balloonBehavior from '../heroes/claire/abilities/claire_eclats_en_serie.js';
import { offerTornadoActions } from '../heroes/claire/abilities/tornado_state.js';
import { TROOPS } from '../stats/troops.js';
import { ABILITIES } from '../stats/abilities.js';

function makeGame() {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('claire', createClaireBehavior());
  return game;
}

function addUnit(game, team, x, y, overrides = {}) {
  const stats = {
    id: `claire-test-${team}-${x}-${y}`,
    name: 'Test unit',
    hp: 1000,
    force: 10,
    atk: 10,
    apt: 10,
    armor: 0,
    magicResist: 0,
    size: 1,
    mass: 1,
    range: 30,
    sight: 200,
    movement: 20,
    attackStyle: 'melee',
    attackCost: 10,
    initialAC: 10,
    acPerTurn: 10,
    attackTypes: ['ground', 'air'],
    basicAttack: { damageType: 'physical', scaling: { atk: 1 } },
    ...overrides,
  };
  const unit = new Troop(stats, team, x, y);
  unit.stunned = false;
  game.board.addTroop(unit);
  game.players[team].units.push(unit);
  return unit;
}

function setupClaire(game, x = 400, y = 250) {
  const claire = new Troop(game.stats.claire, 0, x, y);
  claire.stunned = false;
  game.board.addTroop(claire);
  game.players[0].units.push(claire);
  game.applyHeroHook(claire, 'onDeployed');
  return claire;
}


test('Claire replaces the former placeholder with three registered skills and an explicit ranged APT splash attack', () => {
  const claire = TROOPS.find((unit) => unit.id === 'claire');
  assert.ok(claire && !claire.placeholder);
  assert.equal(claire.attackStyle, 'ranged');
  assert.equal(claire.attackCost, 13);
  assert.deepEqual(claire.basicAttack.scaling, { apt: 1.3 });
  assert.equal(claire.basicAttack.aoeRadius, 42);
  assert.deepEqual(ABILITIES.filter((ability) => ability.troop === 'claire').map((ability) => ability.id), [
    'claire_surpression', 'claire_danse_tornade', 'claire_eclats_en_serie',
  ]);
});

test('Claire’s temporary tornado actions are discarded when she dies', () => {
  const game = makeGame();
  const claire = setupClaire(game);
  offerTornadoActions(game, claire);
  assert.deepEqual(
    game.players[0].abilityHand.cards.filter((card) => card.temporaryAction).map((card) => card.abilityId).sort(),
    ['claire_tornado_adjust', 'claire_tornado_disable'],
  );

  game.applyDamage(claire, claire.hp, null, { damageType: 'true' });

  assert.equal(game.players[0].abilityHand.cards.some((card) => card.temporaryAction), false);
});

test('Surpression boosts Claire’s base attack and grants Tailwind to allies caught in its explosion', () => {
  const game = makeGame();
  const claire = setupClaire(game);
  const enemy = addUnit(game, 1, 500, 250);
  const ally = addUnit(game, 0, 525, 250);
  const data = game.abilities.claire_surpression;

  surpressionBehavior.castAbility(game, claire, data);
  assert.equal(claire.skillStatMultiplier('basicAttackDamage'), 1.12);
  assert.equal(claire.skillStatMultiplier('basicAttackRadius'), 1.3);
  claire.ac = claire.stats.attackCost;
  game.attack(claire, enemy);

  assert.ok(enemy.hp < 1000);
  assert.equal(ally.effects.find((effect) => effect.type === 'buff-amplification')?.remainingTurns, 8);
});

test('Claire’s passive amplifies positive temporary effects and movement bonus is conditional by segment', () => {
  const game = makeGame();
  const claire = setupClaire(game);
  const shieldedAlly = addUnit(game, 0, 500, 250);
  shieldedAlly.addEffect({ id: 'temporary-shield', type: 'shield', remainingAmount: 100, remainingTurns: 3 });
  assert.equal(shieldedAlly.effects.find((effect) => effect.type === 'shield').remainingAmount, 100);

  const baseMovement = claire.movementSpeedMultiplierForSegment({ x: claire.x, y: claire.y }, { x: claire.x - 20, y: claire.y });
  const forwardMovement = claire.movementSpeedMultiplierForSegment({ x: claire.x, y: claire.y }, { x: claire.x + 20, y: claire.y });
  assert.equal(baseMovement, 1);
  assert.ok(forwardMovement > 1);
  const alliedBuff = {
    id: `claire-tailwind-${claire.id}`,
    type: 'buff-amplification',
    category: 'buff',
    amount: 0.2,
    movementUnderEnemyTurret: true,
    movementBonusBase: 1,
    movementBonusAptRatio: 0.025,
    remainingTurns: 4,
  };
  shieldedAlly.addEffect(alliedBuff);
  shieldedAlly.addEffect({ id: 'temporary-shield-2', type: 'shield', remainingAmount: 100, remainingTurns: 3 });
  assert.equal(shieldedAlly.effects.find((effect) => effect.id === 'temporary-shield-2').remainingAmount, 120);
});

test('Danse tornade starts, maintains, adjusts and disables the orbit with no free-turn upkeep', () => {
  const game = makeGame();
  const claire = setupClaire(game);
  const enemy = addUnit(game, 1, 470, 250);
  game.players[0].ap = 500;
  const data = game.abilities.claire_danse_tornade;
  tornadoBehavior.castAbility(game, claire, data, { x: 470, y: 250 });
  assert.equal(claire.orbitingField.radius, 70);
  assert.ok(claire.effects.some((effect) => effect.type === 'move-speed' && effect.multiplier === 0.7));

  game.turns.currentTeam = 0;
  tornadoBehavior.onTurnEnd(game, claire);
  assert.equal(game.players[0].ap, 425);
  assert.equal(enemy.hp, 984);
  assert.ok(enemy.knockbackWaypoints?.length);

  const before = claire.orbitingField.radius;
  tornadoBehavior.castAbility(game, claire, data, { x: claire.x + before + 100, y: claire.y });
  assert.ok(Math.abs(claire.orbitingField.radius - before) <= data.orbitBandWidth);
  tornadoBehavior.castAbility(game, claire, data, { x: claire.x, y: claire.y });
  assert.equal(claire.orbitingField, null);
  assert.ok(!claire.effects.some((effect) => effect.id === `claire-tornado-slow-${claire.id}`));
});

test('Éclats en série resolves first contact through its custom projectile hook and creates follow-up generations', () => {
  const game = makeGame();
  const claire = setupClaire(game);
  const first = addUnit(game, 1, 460, 250);
  const second = addUnit(game, 1, 500, 250);
  const data = game.abilities.claire_eclats_en_serie;
  balloonBehavior.castAbility(game, claire, data, {
    x: 540,
    y: 250,
    actionId: 'claire-test-chain',
  });
  const large = game.board.projectiles[0];
  assert.equal(large.visual.kind, 'balloon');
  assert.equal(game.applyHeroHook(claire, 'onProjectileFrame', large, 1), true);
  assert.ok(first.hp < 1000 && second.hp < 1000);
  assert.equal(game.board.projectiles.length, 1);
  assert.equal(game.board.projectiles[0].generation, 1);

  balloonBehavior.onProjectileFrame(game, claire, game.board.projectiles[0], 1);
  assert.ok(game.board.projectiles.some((projectile) => projectile.generation === 2));
  for (const projectile of [...game.board.projectiles])
    balloonBehavior.onProjectileFrame(game, claire, projectile, 1);
  assert.ok(first.hp < second.hp + 1000);
});

test('Éclats en série applies its 60% building damage reduction through generic ability damage', () => {
  const game = makeGame();
  const claire = setupClaire(game);
  const building = addUnit(game, 1, 500, 250, { isBuilding: true, countsAsBuilding: true });
  const data = game.abilities.claire_eclats_en_serie;
  const dealt = game.damageWithAbility({ ...data, actionInstanceId: 'claire-building-test' }, claire, building);

  assert.ok(Math.abs(dealt - 12.8) < 0.001);
  assert.ok(Math.abs(building.hp - 987.2) < 0.001);
});
