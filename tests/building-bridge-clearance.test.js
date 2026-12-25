import test from 'node:test';
import assert from 'node:assert/strict';
import { DeploymentSystem } from '../core/player/deployment.js';
import { planDeploymentPushes } from '../core/movement/pathfinding.js';
import { Troop } from '../combat/units/troop.js';
import { SUMMON_STATS as ELI_SUMMON_STATS } from '../stats/heroes/eli/summons.js';
import rangedFoundry from '../stats/heroes/reby/abilities/reby_ranged_spawner.js';
import meleeFoundry from '../stats/heroes/reby/abilities/reby_melee_spawner.js';
import { HERO_STATS as REBY_STATS } from '../stats/heroes/reby/stats.js';

const Deployment = DeploymentSystem(class {});

function makeGame() {
  const game = new Deployment();
  game.board = {
    width: 1512,
    height: 616,
    bridges: [{ x: 700, y: 250, w: 112, h: 88 }],
    centralHazard: { phase: 'dormant', smallBridges: [{ x: 400, y: 280, w: 56, h: 56 }] },
    troops: [],
    turrets: [],
    towers: [],
    addTroop(troop) { this.troops.push(troop); },
  };
  game.isBlockedByTerrain = () => false;
  game.isInsideEnemyInhibitionRange = () => false;
  game.recordMovementDiagnostic = () => {};
  game.players = [];
  return game;
}

test('building placements are rejected on and within the bridge clearance while ordinary troops are unaffected', () => {
  const game = makeGame();
  const building = { id: 'test-building', isBuilding: true, bridgeClearanceRequired: true, size: 1, movementType: 'ground' };
  const troop = { ...building, isBuilding: false };
  assert.ok(game.getPlacementFailureReasons(0, 756, 294, building).includes('building is on or too close to a bridge'));
  assert.ok(game.getPlacementFailureReasons(0, 756, 308, building).includes('building is on or too close to a bridge'));
  assert.deepEqual(game.getPlacementFailureReasons(0, 756, 294, troop), []);
  assert.deepEqual(game.getPlacementFailureReasons(0, 629, 294, building), []);
});

test('a card deployment preview reports the bridge restriction', () => {
  const game = makeGame();
  game.stats = { test_building: { id: 'test_building', isBuilding: true, bridgeClearanceRequired: true, size: 1, movementType: 'ground' } };
  const plan = game.getDeploymentPlan({ troopId: 'test_building' }, 756, 294, 0);
  assert.equal(plan.valid, false);
  assert.match(plan.message, /too close to a bridge/);
});

test('an automatic building summon is moved to the nearest available safe fallback', () => {
  const game = makeGame();
  game.findNearbyFreeSpawnPosition = () => ({ x: 300, y: 200 });
  game.resolveDeploymentPushes = () => ({ success: true });
  const building = { id: 'summon', x: 756, y: 294, collisionRadius: 14, stats: { isBuilding: true, bridgeClearanceRequired: true } };
  const added = game.addTroop(building, { registerWithPlayer: false });
  assert.equal(added, building);
  assert.deepEqual({ x: building.x, y: building.y }, { x: 300, y: 200 });
});

test('bridge clearance fallback can relocate a summoned building already on the board', () => {
  const game = makeGame();
  const building = {
    id: 'existing-summon', x: 756, y: 294, team: 0, hp: 100, collisionRadius: 14,
    stats: { isBuilding: true, bridgeClearanceRequired: true, size: 1, movementType: 'ground' },
  };
  game.board.troops.push(building);
  assert.equal(game.ensureBuildingBridgeClearance(building, 100), true);
  assert.equal(game.isBuildingPlacementNearBridge(building.x, building.y, building.collisionRadius), false);
});

test('a building cannot bypass bridge clearance through a non-resolving addTroop call', () => {
  const game = makeGame();
  const building = { id: 'direct-summon', x: 756, y: 294, collisionRadius: 14, stats: { isBuilding: true, bridgeClearanceRequired: true } };
  assert.equal(game.addTroop(building, { resolve: false, registerWithPlayer: false }), null);
  assert.equal(game.board.troops.includes(building), false);
});

test('a building stays anchored while mobile occupants are pushed out of its footprint', () => {
  const game = makeGame();
  game.isBlockedByTerrain = () => false;
  const mobile = {
    id: 'mobile', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: false, size: 1, mass: 1, movementType: 'ground' },
  };
  const building = {
    id: 'building', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: true, bridgeClearanceRequired: true, size: 1, mass: 4, movementType: 'ground' },
  };
  game.board.troops.push(mobile);
  const plan = planDeploymentPushes(game, [building], { timeLimitMs: 1000 });
  assert.equal(plan.success, true);
  assert.deepEqual(plan.positions.get(building), { x: 500, y: 300 });
  assert.notDeepEqual(plan.positions.get(mobile), { x: 500, y: 300 });
  assert.deepEqual({ x: mobile.x, y: mobile.y }, { x: 500, y: 300 }, 'planning does not commit the push');
});

test('deployment displacement fails when an occupant cannot be moved around fixed terrain', () => {
  const game = makeGame();
  game.isBlockedByTerrain = (x, y) => Math.hypot(x - 500, y - 300) > 0.001;
  const mobile = {
    id: 'blocked-mobile', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: false, size: 1, mass: 1, movementType: 'ground' },
  };
  const building = {
    id: 'blocked-building', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: true, bridgeClearanceRequired: true, size: 1, mass: 4, movementType: 'ground' },
  };
  game.board.troops.push(mobile);
  const plan = planDeploymentPushes(game, [building], { timeLimitMs: 1000 });
  assert.equal(plan.success, false);
  assert.equal(plan.reason, 'no-solution');
  assert.deepEqual({ x: mobile.x, y: mobile.y }, { x: 500, y: 300 }, 'failed planning is transactional');
});

test('a card building deployment is refused without charging Ink when occupant displacement has no solution', () => {
  const game = makeGame();
  const buildingStats = {
    id: 'blocked-card-building', name: 'Blocked Building', isPlayableHero: true, isBuilding: true,
    size: 1, mass: 2, movementType: 'ground', hp: 100, movement: 0, range: 0,
    initialAC: 0, acPerTurn: 0, attackCost: 0, attackStyle: 'none', attackTypes: [], basicAttack: null,
  };
  game.phase = 'battle';
  game.winner = null;
  game.players = [{ ink: 500, units: [], heroHand: { play() {} }, consumeDeploymentEffects() { return []; } }];
  game.activePlayer = () => game.players[0];
  game.academyStatsForDeployment = (stats) => stats;
  game.getDeploymentPlan = () => ({ valid: true, positions: [{ x: 500, y: 300, radius: 14 }] });
  game.planDeploymentPushes = (troops, options) => planDeploymentPushes(game, troops, options);
  game.history = { deployment() {} };
  game.stats = { [buildingStats.id]: buildingStats };
  game.board.troops.push({
    id: 'trapped', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: false, size: 1, mass: 1, movementType: 'ground' },
  });
  game.isBlockedByTerrain = (x, y) => Math.hypot(x - 500, y - 300) > 0.001;
  const card = { troopId: buildingStats.id, inkCost: 100 };
  assert.equal(game.deploy(card, 500, 300), false);
  assert.equal(game.players[0].ink, 500);
  assert.equal(game.board.troops.some((unit) => unit instanceof Troop && unit.stats.id === buildingStats.id), false);
});

test('a directly placed summoned building is refused instead of falling back if pushing occupants fails', () => {
  const game = makeGame();
  game.isBlockedByTerrain = (x, y) => Math.hypot(x - 500, y - 300) > 0.001;
  game.findNearbyFreeSpawnPosition = () => ({ x: 900, y: 400 });
  const mobile = {
    id: 'trapped-for-summon', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: false, size: 1, mass: 1, movementType: 'ground' },
  };
  const building = {
    id: 'direct-building', x: 500, y: 300, hp: 100, collisionRadius: 14,
    stats: { isBuilding: true, bridgeClearanceRequired: true, size: 1, mass: 4, movementType: 'ground' },
  };
  game.board.troops.push(mobile);
  assert.equal(game.addTroop(building, { directBuildingPlacement: true, registerWithPlayer: false }), null);
  assert.equal(game.board.troops.includes(building), false);
  assert.deepEqual({ x: mobile.x, y: mobile.y }, { x: 500, y: 300 });
});

test('ordinary building obstacles such as walls do not inherit bridge deployment clearance', () => {
  const game = makeGame();
  const wall = { id: 'trump-wall', isBuilding: true, isPhysicalObstacle: true, size: 1, movementType: 'ground' };
  assert.deepEqual(game.getPlacementFailureReasons(0, 756, 294, wall), []);
});

test('directly placed Eli and Reby buildings opt into bridge clearance explicitly', () => {
  assert.equal(ELI_SUMMON_STATS.golem.bridgeClearanceRequired, true);
  assert.equal(rangedFoundry.buildingStats.bridgeClearanceRequired, true);
  assert.equal(meleeFoundry.buildingStats.bridgeClearanceRequired, true);
});
