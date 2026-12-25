import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { TROOPS } from '../stats/troops.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { AbilityCard } from '../resources/cards/ability_card.js';
import { EffectSystem } from '../combat/effects/system.js';

function makeGameWithTarget() {
  const game = new Game();
  const target = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 100 }, 1, 900, 200);
  target.game = game;
  game.board.troops.push(target);
  return { game, target };
}

test('psychological Passion tracks independently, caps at its threshold, bursts, and charms', () => {
  const { game, target } = makeGameWithTarget();
  const source = { team: 0, stats: { id: 'minoa' } };
  const threshold = target.maxHp * 0.5;
  assert.equal(game.applyPsychologicalDamage(target, 'passion', threshold * 0.6, source), threshold * 0.6);
  assert.equal(target.psychologicalMeters.passion.amount, threshold * 0.6);
  assert.ok(target.effects.some((effect) => effect.type === 'psychological-damage-meter'));
  game.applyPsychologicalDamage(target, 'passion', threshold * 0.5, source);
  assert.equal(target.psychologicalMeters.passion.amount, 0);
  const passionBurst = target.effects.find((effect) => effect.type === 'psychological-burst');
  const charm = target.effects.find((effect) => effect.type === 'charm');
  assert.ok(passionBurst);
  assert.ok(passionBurst.iconUrl.endsWith('/passion-proc.png'));
  assert.ok(charm);
  assert.ok(charm.iconUrl.endsWith('/charm.png'));
  assert.equal(target.charmed, true);
  assert.ok(target.hp < target.maxHp);
});

test('all charm effects use the shared charm icon without requiring Passion', () => {
  const { target } = makeGameWithTarget();
  target.addEffect({ id: 'external-charm', type: 'charm', remainingTurns: 2 });
  assert.ok(target.effects[0].iconUrl.endsWith('/charm.png'));
});

test('Minoa has a lazy hero module with individually registered ability handlers', async () => {
  const behavior = await loadHeroBehavior('minoa');
  assert.equal(behavior.heroId, 'minoa');
  assert.deepEqual(Object.keys(behavior.abilities).sort(), [
    'minoa_attraction_toxique', 'minoa_larme_de_solitude', 'minoa_passion_rebelle',
  ]);
});

test('Coeur volage resets Minoa focus at her actual team turn start and can select air or ground', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('minoa', await loadHeroBehavior('minoa'));
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  const near = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 100 }, 1, 600, 300);
  const far = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), movementType: 'air', hp: 100 }, 1, 680, 300);
  game.board.addTroop(minoa);
  game.board.addTroop(near);
  game.board.addTroop(far);
  game.players[0].units.push(minoa);
  game.players[1].units.push(near, far);
  minoa.focus = near;

  game.turns.currentTeam = 1;
  game.endTurnResolution = { ending: game.players[1], autoAttacks: [], iterations: 0 };
  game.finishEndTurn(game.players[1]);

  assert.equal(minoa.focus, far);
  assert.equal(minoa.canTarget(far), true);
  assert.deepEqual(minoa.stats.attackTypes, ['ground', 'air']);
  assert.equal(minoa.stats.movementType, 'air');
  assert.equal(minoa.stats.preferredTargetTag, 'any');
  minoa.stunned = false;
  minoa.ac = minoa.stats.attackCost;
  game.autoAttack(game.players[0]);
  assert.ok(game.board.attackAnimations.some((animation) => animation.attacker === minoa && animation.target === far));

  game.turns.currentTeam = 1;
  minoa.focus = near;
  game.applyHeroHook(minoa, 'onTeamTurnStart');
  assert.equal(minoa.focus, near);
});

test('Minoa keeps her farthest visible focus while approaching it and does not attack a closer target instead', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('minoa', await loadHeroBehavior('minoa'));
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  const near = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 100 }, 1, 620, 300);
  const far = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 100 }, 1, 730, 300);
  game.board.addTroop(minoa);
  game.board.addTroop(near);
  game.board.addTroop(far);
  minoa.focus = near;
  game.applyHeroHook(minoa, 'onTeamTurnStart');
  assert.equal(minoa.focus, far);

  minoa.stunned = false;
  minoa.ac = minoa.stats.attackCost;
  game.players[0].units.push(minoa);
  game.autoAttack(game.players[0]);

  assert.equal(minoa.focus, far);
  assert.equal(game.board.attackAnimations.some((animation) => animation.attacker === minoa), false);
  game.executeBeginningMovement(game.players[0], { units: [minoa], applyMomentum: false });
  assert.equal(minoa.focus, far);
  assert.equal(minoa.isMoving(), true);
});

test('Minoa retains an in-range target acquired during a no-movement turn plan', () => {
  const game = new Game();
  game.phase = 'battle';
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  minoa.stunned = false;
  const enemy = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 100 }, 1, 600, 300);
  game.board.addTroop(minoa);
  game.board.addTroop(enemy);
  minoa.focus = null;

  game.executeBeginningMovement(game.players[0], { units: [minoa], applyMomentum: false });

  assert.equal(minoa.focus, enemy);
  assert.equal(minoa.isMoving(), false);
});

test('direct magic damage applies Minoa psychological pressure after health damage and shields can absorb it', () => {
  const { game, target } = makeGameWithTarget();
  const minoaStats = TROOPS.find((unit) => unit.id === 'minoa');
  const minoa = new Troop(minoaStats, 0, 500, 200);
  minoa.game = game;
  game.board.troops.push(minoa);
  game.applyDamage(target, 20, minoa, { damageType: 'magic' });
  assert.equal(target.psychologicalMeters.passion.amount, 10);
  target.addEffect({
    id: 'test-psych-shield', type: 'shield', remainingAmount: 8,
    shieldDamageTypes: ['psychological'], remainingTurns: 3,
  });
  game.applyPsychologicalDamage(target, 'passion', 5, minoa);
  assert.equal(target.effects.find((effect) => effect.id === 'test-psych-shield').remainingAmount, 3);
  assert.equal(target.psychologicalMeters.passion.amount, 10);
});

test('Minoa delayed strike falls from above and applies damage only when its slower animation lands', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('minoa', await loadHeroBehavior('minoa'));
  game.players[0].ap = 1000;
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  minoa.stunned = false;
  minoa.ac = 100;
  const target = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 1000, magicResist: 0 }, 1, 600, 300);
  game.board.addTroop(minoa);
  game.board.addTroop(target);
  game.players[0].units.push(minoa);
  const card = new AbilityCard(game.abilities.minoa_larme_de_solitude);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, minoa, target.x, target.y), true);
  game.board.strikes[0].remainingTurns = 1;
  game.tickStrikes();
  const animation = game.board.attackAnimations.find((entry) => entry.kind === 'sprite-sequence');
  assert.ok(animation);
  assert.equal(animation.duration, 3);
  assert.equal(animation.fallHeight, 112);
  assert.equal(target.hp, 1000);
  game.update(3.01);
  assert.ok(target.hp < 1000);
});

test('Minoa Passion rebelle accepts self-targeting and applies a type-limited shield', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('minoa', await loadHeroBehavior('minoa'));
  game.players[0].ap = 1000;
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  minoa.stunned = false;
  game.board.addTroop(minoa);
  game.players[0].units.push(minoa);
  const card = new AbilityCard(game.abilities.minoa_passion_rebelle);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, minoa, minoa.x, minoa.y, minoa), true);
  const shield = minoa.effects.find((effect) => effect.sourceActionType === 'minoa_passion_rebelle');
  assert.ok(shield);
  assert.deepEqual(shield.shieldDamageTypes, ['magic', 'psychological']);
});

test('Attraction toxique resolves its straight projectile before linking the first two enemy heroes', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('minoa', await loadHeroBehavior('minoa'));
  game.players[0].ap = 1000;
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  minoa.stunned = false;
  const enemyA = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 1000, magicResist: 0 }, 1, 600, 300);
  const enemyB = new Troop({ ...TROOPS.find((unit) => unit.id === 'rookie'), hp: 1000, magicResist: 0 }, 1, 680, 300);
  game.board.addTroop(minoa);
  game.board.addTroop(enemyA);
  game.board.addTroop(enemyB);
  game.players[0].units.push(minoa);
  const card = new AbilityCard(game.abilities.minoa_attraction_toxique);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, minoa, 720, 300), true);
  const charge = game.board.attackAnimations.find((animation) => animation.kind === 'directional-charge');
  const projectile = game.board.attackAnimations.find((animation) => animation.kind === 'projectile');
  assert.equal(charge.duration, 1);
  assert.equal(projectile.delaySeconds, 1);
  assert.equal(projectile.projectileVerticalArc || 0, 0);
  projectile.elapsed = projectile.delaySeconds + projectile.duration;
  game.update(0.01);
  const linkA = enemyA.effects.find((effect) => effect.type === 'minoa-enemy-link');
  const linkB = enemyB.effects.find((effect) => effect.type === 'minoa-enemy-link');
  assert.ok(linkA && linkB);
  assert.equal(linkA.linkId, linkB.linkId);
  assert.equal(linkA.activeUntilRemoved, true);
  assert.equal(linkA.remainingTurns, undefined);
  assert.ok(linkA.iconUrl.includes('minoa-attraction-toxique.png'));
  assert.ok(enemyA.hp < 1000 && enemyB.hp < 1000);
  enemyA.tickEffects();
  assert.ok(enemyA.effects.some((effect) => effect.type === 'minoa-enemy-link'));
  enemyB.hp = 0;
  game.applyHeroHook(enemyA, 'onTurnEnd');
  assert.equal(enemyA.effects.some((effect) => effect.type === 'minoa-enemy-link'), false);
});

test('Minoa’s ally link cannot be cleansed but remains transferable by Milo', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.heroBehaviors.set('minoa', await loadHeroBehavior('minoa'));
  const minoa = new Troop(game.stats.minoa, 0, 500, 300);
  const ally = new Troop({ ...game.stats.rookie, hp: 1000 }, 0, 540, 300);
  const enemy = new Troop({ ...game.stats.rookie, hp: 1000 }, 1, 600, 300);
  minoa.focus = enemy;
  for (const unit of [minoa, ally, enemy]) {
    unit.stunned = false;
    game.board.addTroop(unit);
  }
  game.players[0].ap = 1000;
  const card = new AbilityCard(game.abilities.minoa_attraction_toxique);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, minoa, 640, 300), true);
  const projectile = game.board.attackAnimations.find((animation) => animation.kind === 'projectile');
  projectile.elapsed = projectile.delaySeconds + projectile.duration;
  game.update(0.01);
  const ricochet = game.board.attackAnimations.find((animation) => animation.kind === 'projectile');
  assert.ok(ricochet, 'the arrow visibly ricochets from the ally to the linked enemy');
  ricochet.elapsed = ricochet.duration;
  game.update(0.01);

  const link = ally.effects.find((effect) => effect.type === 'minoa-ally-link');
  assert.ok(link);
  assert.equal(link.purgeable, false);
  assert.equal(link.transferable, true);
  assert.equal(EffectSystem.cleanse(ally), 0);
  assert.ok(ally.effects.includes(link));
  assert.equal(link.visual.style, 'lightning');

  ally.movementRemaining = 100;
  assert.equal(game.move(ally, ally.x + 30, ally.y), false, 'manual movement stays disabled');
  game.players[0].ap = 1000;
  const selfSkill = new AbilityCard(game.abilities.rookie_overdrive);
  game.players[0].abilityHand.cards.push(selfSkill);
  assert.equal(game.cast(selfSkill, ally, ally.x, ally.y, ally), true,
    'a linked ally may still cast a normal ability');
  const movementSkill = {
    id: 'test-ally-dash', troop: 'rookie', apCost: 0, acCost: 0,
    targeting: 'unit', targetTeam: 'enemy', targetRange: 200,
    dashToTarget: true, dashIgnoresTerrain: true,
  };
  game.abilities[movementSkill.id] = movementSkill;
  const movementCard = new AbilityCard(movementSkill);
  game.players[0].abilityHand.cards.push(movementCard);
  assert.equal(game.cast(movementCard, ally, enemy.x, enemy.y, enemy), true,
    'a linked ally may cast an ability that moves it');
});
