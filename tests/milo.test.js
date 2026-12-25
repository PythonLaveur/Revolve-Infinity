import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { AbilityCard } from '../resources/cards/ability_card.js';
import { EffectSystem } from '../combat/effects/system.js';

test('Milo is registered as a playable hero and exposes three skills plus the recast', async () => {
  const game = new Game();
  const behavior = await loadHeroBehavior('milo');
  game.heroBehaviors.set('milo', behavior);
  assert.equal(game.stats.milo.name, 'Milo');
  assert.ok(game.stats.milo);
  assert.deepEqual(Object.keys(behavior.abilities).sort(), [
    'milo_bombe_a_eau', 'milo_papa', 'milo_plus_jamais_seul', 'milo_un_pour_tous', 'milo_water_pistol',
  ]);
  assert.equal(game.abilities.milo_un_pour_tous.temporaryActionOnly, true);
});

test('Stand by Me clears a quarter of every existing psychological meter per actual healing', async () => {
  const game = new Game();
  const milo = new Troop(game.stats.milo, 0, 400, 300);
  const ally = new Troop(game.stats.rookie, 0, 430, 300);
  milo.stunned = false;
  ally.hp -= 30;
  game.board.addTroop(milo);
  game.board.addTroop(ally);
  game.heroBehaviors.set('milo', await loadHeroBehavior('milo'));
  game.applyPsychologicalDamage(ally, 'passion', 12, { team: 1 });
  game.applyPsychologicalDamage(ally, 'opprobrium', 8, { team: 1 });

  const healed = game.applyHealing(ally, 20, milo);

  assert.equal(healed, 20);
  assert.equal(ally.psychologicalMeters.passion.amount, 7);
  assert.equal(ally.psychologicalMeters.opprobrium.amount, 3);
});

test('psychological resistance reduces meter application through the shared resolver', () => {
  const game = new Game();
  const target = new Troop(game.stats.rookie, 1, 900, 300);
  target.addEffect({ id: 'test-psych-resist', type: 'test', psychologicalResistanceBonus: 100 });

  assert.equal(game.applyPsychologicalDamage(target, 'passion', 20), 10);
  assert.equal(target.psychologicalMeters.passion.amount, 10);
});

test('Milo can cross the river without changing the movement type used for combat targeting', () => {
  const game = new Game();
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const rookie = new Troop(game.stats.rookie, 0, 500, 300);
  const x = game.board.river.x + game.board.river.w / 2;

  assert.equal(game.isBlockedByTerrain(x, 100, milo.collisionRadius, 'ground', milo), false);
  assert.equal(game.isBlockedByTerrain(x, 100, rookie.collisionRadius, 'ground', rookie), true);
  assert.equal(milo.stats.movementType || 'ground', 'ground');
});

test('Milo fires one water jet that sequentially ricochets enemy, ally, enemy, ally, enemy', async () => {
  const game = new Game();
  game.phase = 'battle';
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const firstEnemy = new Troop(game.stats.rookie, 1, 555, 300);
  const firstAlly = new Troop(game.stats.rookie, 0, 610, 300);
  const secondEnemy = new Troop(game.stats.rookie, 1, 665, 300);
  const secondAlly = new Troop(game.stats.rookie, 0, 710, 300);
  const finalEnemy = new Troop(game.stats.rookie, 1, 760, 300);
  for (const unit of [milo, firstEnemy, firstAlly, secondEnemy, secondAlly, finalEnemy]) {
    unit.stunned = false;
    game.board.addTroop(unit);
  }
  firstAlly.hp -= 20;
  secondAlly.hp -= 20;
  milo.ac = milo.stats.attackCost;
  game.heroBehaviors.set('milo', await loadHeroBehavior('milo'));

  assert.equal(game.attack(milo, firstEnemy), true);
  assert.equal(game.board.attackAnimations.length, 1, 'only the first water projectile is in flight at once');
  const expectedOrder = [firstEnemy, firstAlly, secondEnemy, secondAlly, finalEnemy];
  const actualOrder = [];
  for (const expected of expectedOrder) {
    const [shot] = game.board.attackAnimations;
    assert.ok(shot, 'the next ricochet is launched after the previous impact');
    assert.equal(shot.target, expected);
    assert.equal(shot.projectileColor, '#62e8ff');
    if (actualOrder.length) {
      assert.deepEqual(shot.from, { x: actualOrder.at(-1).x, y: actualOrder.at(-1).y },
        'each bounce starts at the preceding target');
    }
    actualOrder.push(expected);
    shot.onProjectileImpact();
    game.board.attackAnimations = game.board.attackAnimations.filter((animation) => animation !== shot);
  }
  assert.equal(game.board.attackAnimations.length, 0);

  assert.ok(firstEnemy.hp < firstEnemy.maxHp);
  assert.ok(secondEnemy.hp < secondEnemy.maxHp);
  assert.ok(finalEnemy.hp < finalEnemy.maxHp);
  assert.ok(firstAlly.hp > firstAlly.maxHp - 20);
  assert.ok(secondAlly.hp > secondAlly.maxHp - 20);
});

test('Never Alone creates its recast and grants psychological resistance from the companion aura', async () => {
  const game = new Game();
  game.phase = 'battle';
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const ally = new Troop(game.stats.rookie, 0, 550, 300);
  for (const unit of [milo, ally]) {
    unit.stunned = false;
    game.board.addTroop(unit);
    game.players[0].units.push(unit);
  }
  game.heroBehaviors.set('milo', await loadHeroBehavior('milo'));
  game.players[0].ap = 1000;
  const card = new AbilityCard(game.abilities.milo_plus_jamais_seul);
  game.players[0].abilityHand.cards.push(card);

  assert.equal(game.cast(card, milo, milo.x, milo.y, ally), true);
  const companion = game.board.troops.find((unit) => unit.stats.id === 'milo_companion');
  const recast = game.players[0].abilityHand.cards.find((entry) => entry.abilityId === 'milo_un_pour_tous');
  assert.ok(companion);
  assert.ok(recast?.temporaryAction);
  game.applyHeroHook(companion, 'onTurnEnd');
  assert.equal(ally.effects.find((effect) => effect.type === 'psychological-resistance')?.psychologicalResistanceBonus, 40);
});

test('One for All previews its two origins and walks through donor, effect, pool and recipient choices', async () => {
  const game = new Game();
  game.phase = 'battle';
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const donor = new Troop(game.stats.rookie, 0, 540, 300);
  const recipient = new Troop(game.stats.hugo, 0, 580, 300);
  const companion = new Troop(game.stats.milo_companion, 0, 560, 320);
  companion.miloCompanionOwnerId = milo.id;
  for (const unit of [milo, donor, recipient, companion]) {
    unit.stunned = false;
    game.board.addTroop(unit);
    game.players[0].units.push(unit);
  }
  donor.hp = donor.maxHp * 0.5;
  const minoaLink = donor.addEffect({ id: 'minoa-test-link', type: 'minoa-ally-link', category: 'debuff',
    isNegative: true, isControl: true, purgeable: false, transferable: true, manualControlDisabled: true,
    displayLabel: 'Attraction toxique', remainingTurns: 3, sourceActionType: 'minoa_attraction_toxique' });
  donor.addEffect({ id: 'milo-test-debuff', type: 'move-speed', category: 'debuff', isNegative: true,
    displayLabel: 'Test slow', multiplier: 0.5, remainingTurns: 3 });
  EffectSystem.cleanse(donor);
  assert.ok(donor.effects.includes(minoaLink), 'Minoa’s link cannot be cleansed');
  assert.equal(donor.effects.some((effect) => effect.id === 'milo-test-debuff'), false);

  game.heroBehaviors.set('milo', await loadHeroBehavior('milo'));
  game.players[0].ap = 1200;
  const card = new AbilityCard(game.abilities.milo_un_pour_tous);
  Object.assign(card, { temporaryAction: true, ownerTeam: 0, allowAnyAlliedCaster: true,
    miloOwnerId: milo.id, miloCompanionId: companion.id });
  game.players[0].abilityHand.cards.push(card);

  assert.equal(game.cast(card, milo, milo.x, milo.y), true);
  assert.equal(card.choiceMenuAfterCast, true, 'the cast opens a choice menu');
  assert.deepEqual(game.abilities.milo_un_pour_tous.preview.cardCenterFields, ['miloOwnerId', 'miloCompanionId']);
  assert.ok(card.choiceOptions.some((option) => option.value === `donor:${companion.id}`), 'the companion is listed as a participant');

  const donorChoice = card.choiceOptions.find((option) => option.value === `donor:${donor.id}`);
  assert.ok(donorChoice);
  assert.equal(game.cast(card, milo, 0, 0, { abilityChoice: donorChoice.value }), true);
  const effectChoice = card.choiceOptions.find((option) => option.value.startsWith(`donate:${donor.id}:`));
  assert.ok(effectChoice);
  assert.match(effectChoice.label, /Attraction toxique/);
  assert.equal(game.cast(card, milo, 0, 0, { abilityChoice: effectChoice.value }), true);
  assert.equal(donor.effects.includes(minoaLink), false);
  assert.equal(card.miloPool[0].sourceActionType, 'minoa_attraction_toxique');

  assert.equal(game.cast(card, milo, 0, 0, { abilityChoice: 'finish-donations' }), true);
  assert.equal(card.miloStage, 'choose-pool-effect');
  const poolChoice = card.choiceOptions.find((option) => option.value === 'pool:0');
  assert.ok(poolChoice);
  assert.equal(game.cast(card, milo, 0, 0, { abilityChoice: poolChoice.value }), true);
  const recipientChoice = card.choiceOptions.find((option) => option.value === `receive:${recipient.id}`);
  assert.ok(recipientChoice);
  assert.equal(game.cast(card, milo, 0, 0, { abilityChoice: recipientChoice.value }), true);
  assert.ok(recipient.effects.some((effect) => effect.receivedThroughOneForAll &&
    effect.displayLabel === 'Attraction toxique' && effect.sourceActionType === 'minoa_attraction_toxique' && effect.purgeable === false));
  assert.equal(game.players[0].abilityHand.cards.includes(card), false, 'the temporary action is consumed when the pool is empty');
});

test('One for All auto-assigns leftover effects to Milo, then the companion, then Milo', async () => {
  const game = new Game();
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const companion = new Troop(game.stats.milo_companion, 0, 520, 300);
  game.board.addTroop(milo);
  game.board.addTroop(companion);
  const card = { miloOwnerId: milo.id, miloCompanionId: companion.id, miloStage: 'choose-pool-effect', miloPool: [0, 1, 2].map((index) => ({
    id: `fallback-${index}`, type: 'move-speed', category: 'debuff', isNegative: true,
    displayLabel: `Fallback ${index}`, multiplier: 0.8, remainingTurns: 2,
  })) };
  const handler = (await loadHeroBehavior('milo')).abilities.milo_un_pour_tous;

  handler.castAbility(game, milo, game.abilities.milo_un_pour_tous, { card, target: { abilityChoice: 'finish-assignments' } });

  assert.deepEqual(milo.effects.map((effect) => effect.displayLabel), ['Fallback 0', 'Fallback 2']);
  assert.deepEqual(companion.effects.map((effect) => effect.displayLabel), ['Fallback 1']);
  assert.equal(card.choiceMenuAfterCast, false);
});

test('Milo bomb impact damages, displaces and leaves a visible puddle', async () => {
  const game = new Game();
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const enemy = new Troop(game.stats.rookie, 1, 540, 300);
  game.board.addTroop(milo);
  game.board.addTroop(enemy);
  game.heroBehaviors.set('milo', await loadHeroBehavior('milo'));
  const behavior = game.heroBehaviors.get('milo').abilities.milo_bombe_a_eau;

  assert.equal(behavior.resolveDelayedStrike(game, milo, { abilityId: 'milo_bombe_a_eau', id: 'strike-1', x: 520, y: 300 }), true);

  assert.ok(enemy.hp < enemy.maxHp);
  assert.ok(game.board.zones.some((zone) => zone.puddle && zone.radius === game.abilities.milo_bombe_a_eau.radius));
});

test('Dad flies to the arena edge, resolves each pass at the plane and leaves the puddle lane at the end', async () => {
  const game = new Game();
  const milo = new Troop(game.stats.milo, 0, 500, 300);
  const enemy = new Troop(game.stats.rookie, 1, 500, 210);
  const ally = new Troop(game.stats.rookie, 0, 520, 250);
  milo.facing = 0;
  milo.stunned = false;
  for (const unit of [milo, enemy, ally]) game.board.addTroop(unit);
  ally.hp -= 20;
  game.heroBehaviors.set('milo', await loadHeroBehavior('milo'));
  const ability = game.abilities.milo_papa;
  const handler = game.heroBehaviors.get('milo').abilities.milo_papa;

  assert.equal(ability.targeting, 'direction');
  game.phase = 'battle';
  game.players[0].ap = ability.apCost;
  const card = new AbilityCard(ability);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, milo, 500, 0), true, game.message);
  const strike = game.board.strikes[0];
  assert.ok(strike.angle < -Math.PI / 2 + 0.01 && strike.angle > -Math.PI / 2 - 0.01,
    'the aim point, not Milo’s previous facing, determines the flight direction');
  assert.equal(handler.resolveDelayedStrike(game, milo, strike), true);
  const flight = game.board.areaEffects.find((effect) => effect.kind === 'milo-hydroplane-flight');
  assert.ok(flight);
  assert.ok(flight.end.y < enemy.y, 'the plane flight extends from Milo to the arena edge');
  assert.equal(enemy.hp, enemy.maxHp, 'the plane has not reached the enemy yet');
  game.applyHeroHook(milo, 'onAreaEffectFrame', { ...flight, remainingSeconds: flight.duration * 0.5 }, flight.duration * 0.5);
  assert.ok(enemy.hp < enemy.maxHp, 'damage resolves when the plane reaches the enemy');
  assert.ok(ally.hp > ally.maxHp - 20, 'healing resolves when the plane reaches the ally');
  assert.ok(game.board.areaEffects.some((effect) => effect.kind === 'milo-water-block-impact'));
  handler.onAreaEffectVisualComplete(game, milo, flight);

  assert.ok(game.board.visualZones.some((zone) => zone.puddle && zone.visual.type === 'oriented-rectangle'));
});
