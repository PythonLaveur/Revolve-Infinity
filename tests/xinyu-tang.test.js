import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import normalityBehavior from '../heroes/xinyu_tang/abilities/xinyu_tang_hypothese_normalite.js';
import regressionBehavior from '../heroes/xinyu_tang/abilities/xinyu_tang_regression_lineaire.js';
import largeNumbersBehavior from '../heroes/xinyu_tang/abilities/xinyu_tang_loi_grands_nombres.js';
import { EFFECT_ICON_URLS } from '../assets/heroes/effect_icons.js';

function makeGame() {
  const game = new Game();
  game.phase = 'battle';
  return game;
}

function addUnit(game, stats, team, x, y) {
  const unit = new Troop(stats, team, x, y);
  unit.stunned = false;
  game.board.addTroop(unit);
  game.players[team].units.push(unit);
  return unit;
}

test('Xin Yu Tang is registered with three abilities and an independently loaded behavior module', async () => {
  const game = new Game();
  assert.ok(game.stats.xinyu_tang);
  assert.equal(game.stats.xinyu_tang.isPlayableHero, true);
  assert.deepEqual(Object.values(game.abilities).filter((ability) => ability.troop === 'xinyu_tang').map((ability) => ability.id), [
    'xinyu_tang_hypothese_normalite',
    'xinyu_tang_regression_lineaire',
    'xinyu_tang_loi_grands_nombres',
  ]);
  const behavior = await loadHeroBehavior('xinyu_tang');
  assert.deepEqual(Object.keys(behavior.abilities).sort(), [
    'xinyu_tang_hypothese_normalite',
    'xinyu_tang_loi_grands_nombres',
    'xinyu_tang_regression_lineaire',
  ]);
});

test('Hypothèse de normalité applies maximum damage and slow at the center with 2D Gaussian falloff', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const enemy = addUnit(game, game.stats.rookie, 1, 500, 300);
  const sigma = game.abilities.xinyu_tang_hypothese_normalite.radius /
    game.abilities.xinyu_tang_hypothese_normalite.gaussianSigmaRadiusRatio;
  const offsetEnemy = addUnit(game, game.stats.rookie, 1, 500 + sigma, 300);
  const centerHpBefore = enemy.hp;
  const offsetHpBefore = offsetEnemy.hp;
  const ability = game.abilities.xinyu_tang_hypothese_normalite;

  normalityBehavior.castAbility(game, xinyu, ability, { x: 500, y: 300, actionId: 'normality-test' });

  const centerDamage = centerHpBefore - enemy.hp;
  const offsetDamage = offsetHpBefore - offsetEnemy.hp;
  assert.ok(centerDamage > offsetDamage && offsetDamage > 0);
  assert.ok(Math.abs(offsetDamage / centerDamage - Math.exp(-0.5)) < 0.04);
  const centerSlow = enemy.effects.find((effect) => effect.sourceActionType === ability.id);
  const offsetSlow = offsetEnemy.effects.find((effect) => effect.sourceActionType === ability.id);
  assert.equal(centerSlow.multiplier, 1 - ability.maximumSlowFraction);
  assert.ok(Math.abs(offsetSlow.multiplier - (1 - ability.maximumSlowFraction * Math.exp(-0.5))) < 0.01);
  assert.equal(game.history.events.some((event) => event.type === 'damage' && event.target === enemy), true);
});

test('Régression linéaire draws an infinite line, then locks contacts onto it without rooting', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const enemy = addUnit(game, game.stats.rookie, 1, 600, 312);
  game.heroBehaviors.set('xinyu_tang', { heroId: 'xinyu_tang', abilities: { [regressionBehavior.abilityId]: regressionBehavior } });
  const ability = game.abilities.xinyu_tang_regression_lineaire;
  regressionBehavior.castAbility(game, xinyu, ability, { x: 500, y: 300, actionId: 'line-test:1' });
  regressionBehavior.castAbility(game, xinyu, ability, { x: 550, y: 300, actionId: 'line-test:1' });
  assert.equal(xinyu.regressionLines[0].end.x, game.board.width);
  assert.equal(xinyu.regressionLines[0].visual.dashed, true);
  game.turns.currentTeam = xinyu.team;
  regressionBehavior.onTurnEnd(game, xinyu);
  regressionBehavior.onTurnEnd(game, xinyu);
  const lock = enemy.effects.find((effect) => effect.type === 'xinyu-line-lock');
  assert.ok(lock);
  assert.equal(Boolean(enemy.rooted), false);
  assert.equal(enemy.stunned, false);
  assert.equal(enemy.y, 300);
  assert.equal(lock.iconUrl, EFFECT_ICON_URLS.xinyuRegressionLine);
  for (let turn = 0; turn < 6; turn++) regressionBehavior.onTurnEnd(game, xinyu);
  assert.equal(enemy.effects.some((effect) => effect.type === 'xinyu-line-lock'), false);
  assert.equal(xinyu.regressionLines.length, 0);
});

test('line-locked enemies keep only the parallel component of pushes and knockback', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const enemy = addUnit(game, game.stats.rookie, 1, 600, 300);
  game.heroBehaviors.set('xinyu_tang', { heroId: 'xinyu_tang', abilities: { [regressionBehavior.abilityId]: regressionBehavior } });
  enemy.addEffect({ id: `${regressionBehavior.abilityId}-lock-test-line-test-1-${enemy.id}`,
    type: 'xinyu-line-lock', movementConstraint: true, lineOrigin: { x: 500, y: 300 },
    lineDirection: { x: 1, y: 0 }, sourceUnit: xinyu, sourceActionType: regressionBehavior.abilityId });
  const constrained = regressionBehavior.constrainForcedDisplacement(game, enemy,
    { x: 600, y: 300 }, { x: 640, y: 340 }, { kind: 'test' });
  assert.equal(constrained.x, 640);
  assert.equal(constrained.y, 300);
  game.knockbackTarget({ x: 500, y: 320 }, enemy, 56);
  assert.ok(enemy.knockbackWaypoints?.length);
  assert.equal(enemy.knockbackWaypoints[0].y, 300);
});

test('line-locked automatic movement and crowd-push corrections remain one-dimensional', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 1050, 100);
  const enemy = addUnit(game, game.stats.rookie, 1, 600, 100);
  const pusher = addUnit(game, game.stats.rookie, 1, 630, 120);
  game.board.turrets = [];
  game.board.towers = [];
  enemy.stats.sight = 500;
  enemy.focus = xinyu;
  game.heroBehaviors.set('xinyu_tang', { heroId: 'xinyu_tang', abilities: { [regressionBehavior.abilityId]: regressionBehavior } });
  enemy.addEffect({ id: `${regressionBehavior.abilityId}-lock-line-${enemy.id}`,
    type: 'xinyu-line-lock', movementConstraint: true, lineOrigin: { x: 500, y: 100 },
    lineDirection: { x: 1, y: 0 }, sourceUnit: xinyu, sourceActionType: regressionBehavior.abilityId });
  const movement = regressionBehavior.planTurnMovement(game, enemy);
  assert.equal(movement.handled, true);
  assert.ok(movement.waypoints.length);
  assert.equal(movement.waypoints[0].y, 100);
  const starts = new Map([[enemy, { x: enemy.x, y: enemy.y }], [pusher, { x: pusher.x, y: pusher.y }]]);
  pusher.x = 610;
  pusher.y = 100;
  game.resolveMovementCollisions(new Set([pusher]), starts);
  assert.equal(enemy.y, 100);
});

test('Loi des grands nombres self-casts 20 persistent Brownian projectiles with its registered sprite', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const ability = game.abilities.xinyu_tang_loi_grands_nombres;
  assert.equal(ability.targeting, 'self');
  largeNumbersBehavior.castAbility(game, xinyu, ability, { x: xinyu.x, y: xinyu.y, actionId: 'missile-test' });
  assert.equal(game.board.projectiles.length, ability.projectileCount);
  assert.equal(ability.projectileCount, 20);
  assert.equal(ability.projectileLifetimeTurns, 12);
  assert.ok(game.board.projectiles.every((projectile) => projectile.visual.spriteKey === 'xinyuLlnProjectile'));

  const first = game.board.projectiles[0];
  const start = { x: first.x, y: first.y };
  largeNumbersBehavior.onTurnStart(game, xinyu);
  const moved = game.board.projectiles.find((projectile) => projectile.id === first.id);
  assert.ok(moved);
  assert.ok(Math.hypot(moved.x - start.x, moved.y - start.y) <= ability.projectileMovementPerTurn + 1e-8);
  assert.equal(moved.turnsRemaining, 11);
  assert.notEqual(moved.renderX, moved.x);
  assert.notEqual(moved.renderY, moved.y);
  const beforeFrame = { x: moved.renderX, y: moved.renderY, heading: moved.heading };
  assert.equal(largeNumbersBehavior.onProjectileFrame(game, xinyu, moved, 1 / 60), true);
  assert.ok(Math.hypot(moved.renderX - beforeFrame.x, moved.renderY - beforeFrame.y) > 0);
  assert.equal(moved.heading, beforeFrame.heading);
  assert.equal(Math.hypot(moved.x - start.x, moved.y - start.y) <= ability.projectileMovementPerTurn + 1e-8, true);
});

test('Loi des grands nombres hits the first enemy on its path and ignores neutral monsters', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const enemy = addUnit(game, game.stats.rookie, 1, 560, 300);
  const neutral = new Troop({ ...game.stats.rookie, id: 'test-neutral', isNeutralMonster: true }, 2, 520, 300);
  game.board.addTroop(neutral);
  const ability = game.abilities.xinyu_tang_loi_grands_nombres;
  largeNumbersBehavior.castAbility(game, xinyu, ability, { x: xinyu.x, y: xinyu.y, actionId: 'missile-hit-test' });
  const projectile = game.board.projectiles[0];
  projectile.x = enemy.x;
  projectile.y = enemy.y;
  const hpBefore = enemy.hp;
  largeNumbersBehavior.onTurnStart(game, xinyu);
  assert.equal(enemy.hp, hpBefore, 'impact damage waits for the projectile flight animation');
  assert.equal(projectile.persistsAcrossTurns, false);
  largeNumbersBehavior.onProjectileFrame(game, xinyu, projectile, 2);
  assert.ok(enemy.hp < hpBefore);
  assert.equal(game.board.projectiles.includes(projectile), false);
  assert.equal(neutral.hp, neutral.maxHp);
  assert.equal(game.history.events.some((event) => event.type === 'damage' && event.target === enemy), true);
});

test('Régression linéaire materializes after two global turn endings and remains in the render list', () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  game.heroBehaviors.set('xinyu_tang', { heroId: 'xinyu_tang', abilities: { [regressionBehavior.abilityId]: regressionBehavior } });
  const ability = game.abilities.xinyu_tang_regression_lineaire;
  regressionBehavior.castAbility(game, xinyu, ability, { x: 500, y: 300, actionId: 'line-render-test' });
  regressionBehavior.castAbility(game, xinyu, ability, { x: 550, y: 300, actionId: 'line-render-test' });
  const line = game.board.visualZones.find((zone) => zone.abilityId === ability.id);
  assert.ok(line?.start && line?.end);
  assert.equal(line.visual.dashed, true);

  game.applyHeroHook(xinyu, 'onTurnEnd');
  assert.equal(line.visual.dashed, true);
  game.applyHeroHook(xinyu, 'onTurnEnd');

  assert.equal(line.visual.dashed, false);
  assert.equal(line.visual.opacity, 1);
  assert.equal(game.board.visualZones.includes(line), true);
});

test('Loi des grands nombres expires projectiles after twelve turn steps', () => {
  const game = makeGame();
  game.board.turrets = [];
  game.board.towers = [];
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const ability = game.abilities.xinyu_tang_loi_grands_nombres;
  largeNumbersBehavior.castAbility(game, xinyu, ability, { x: xinyu.x, y: xinyu.y, actionId: 'missile-life-test' });
  for (let turn = 0; turn < ability.projectileLifetimeTurns - 1; turn++) largeNumbersBehavior.onTurnStart(game, xinyu);
  assert.equal(game.board.projectiles.length, ability.projectileCount);
  largeNumbersBehavior.onTurnStart(game, xinyu);
  assert.equal(game.board.projectiles.length, 0);
});

test('Xin Yu Tang fires two converging hooks that independently damage every enemy crossed', async () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const centeredTarget = addUnit(game, game.stats.rookie, 1, 600, 300);
  const upperSideTarget = addUnit(game, game.stats.rookie, 1, 580, 316);
  const lowerSideTarget = addUnit(game, game.stats.rookie, 1, 580, 284);
  xinyu.stunned = false;
  xinyu.ac = xinyu.stats.attackCost;
  game.heroBehaviors.set('xinyu_tang', await loadHeroBehavior('xinyu_tang'));
  const hpBefore = [centeredTarget.hp, upperSideTarget.hp, lowerSideTarget.hp];

  assert.ok(game.attack(xinyu, centeredTarget));
  const hooks = game.board.attackAnimations.filter((animation) => animation.kind === 'converging-hook-projectile');
  assert.equal(hooks.length, 2);
  assert.deepEqual(hooks.map((hook) => [hook.projectileVisualWidth, hook.projectileVisualHeight]), [[10.5, 56], [10.5, 56]]);
  assert.ok(hooks.every((hook) => hook.projectileSpriteAxisOffsetRadians === Math.PI / 2));
  assert.deepEqual(hooks.map((hook) => hook.projectileSpriteKey).sort(), ['xinyuCrochet', 'xinyuCrochetAlt']);
  for (const hook of hooks) {
    assert.ok(Math.abs(hook.pathLength / hook.duration - 168) < 1e-8);
    const [start, firstPoint, secondPoint] = hook.pathPoints;
    const firstAngle = Math.atan2(firstPoint.y - start.y, firstPoint.x - start.x);
    assert.ok(Math.abs(Math.abs(firstAngle) - 20 * Math.PI / 180) < 1e-6);
    const finalStart = hook.pathPoints.at(-2);
    const finalEnd = hook.pathPoints.at(-1);
    const finalDx = finalEnd.x - finalStart.x;
    const finalDy = finalEnd.y - finalStart.y;
    assert.ok(Math.abs(finalDx) < 0.1, 'the converging segment is perpendicular to the horizontal firing axis');
    const finalLength = Math.hypot(finalDx, finalDy);
    const lineAngleChange = Math.acos(Math.min(1,
      Math.abs((Math.cos(firstAngle) * finalDx + Math.sin(firstAngle) * finalDy) / finalLength)));
    assert.ok(Math.abs(lineAngleChange - 70 * Math.PI / 180) < 0.05,
      `expected a 70-degree change between the ray and convergence line; got ${lineAngleChange * 180 / Math.PI}`);
    assert.ok(Math.hypot(secondPoint.x - firstPoint.x, secondPoint.y - firstPoint.y) > 0);
  }
  for (const hook of hooks) hook.onProjectileImpact();

  const centeredDamage = hpBefore[0] - centeredTarget.hp;
  const sideDamage = [hpBefore[1] - upperSideTarget.hp, hpBefore[2] - lowerSideTarget.hp];
  assert.ok(centeredDamage > 0);
  assert.ok(sideDamage.every((damage) => damage > 0));
  assert.equal(centeredDamage, sideDamage[0] + sideDamage[1]);
  assert.equal(game.history.events.filter((event) => event.type === 'damage' && event.target === centeredTarget).length, 2);
});

test('Risk Management converts enough basic attack damage into a magic shield with generic control immunity', async () => {
  const game = makeGame();
  const xinyu = addUnit(game, game.stats.xinyu_tang, 0, 500, 300);
  const enemy = addUnit(game, game.stats.rookie, 1, 550, 300);
  game.heroBehaviors.set('xinyu_tang', await loadHeroBehavior('xinyu_tang'));

  for (let hit = 0; hit < 3; hit++) game.applyHeroHook(xinyu, 'onBasicAttack', enemy, 40);
  const shield = xinyu.effects.find((effect) => effect.type === 'shield' && effect.controlImmunity);
  assert.ok(shield);
  assert.deepEqual(shield.shieldDamageTypes, ['magic']);
  assert.equal(xinyu.addEffect({ id: 'blocked-stun', type: 'stun', remainingTurns: 1 }), false);
  assert.equal(xinyu.stunned, false);
});
