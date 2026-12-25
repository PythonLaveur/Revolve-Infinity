import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image ||= class ImageStub { src = ''; };
const [{ Game }, { Troop }, { ABILITIES }, { TROOPS }, { AbilityCard }, { TroopCard }, { loadHeroBehavior }, { plantSeeds }] = await Promise.all([
  import('../core/game.js'),
  import('../combat/units/troop.js'),
  import('../stats/abilities.js'),
  import('../stats/troops.js'),
  import('../resources/cards/ability_card.js'),
  import('../resources/cards/troop_card.js'),
  import('../heroes/registry.js'),
  import('../heroes/zvenko/passive.js'),
]);

test('Zvenko is registered with three standard skills and two temporary actions', async () => {
  assert.ok(TROOPS.some((troop) => troop.id === 'zvenko'));
  const abilities = ABILITIES.filter((ability) => ability.troop === 'zvenko');
  assert.equal(abilities.filter((ability) => !ability.temporaryActionOnly).length, 3);
  assert.equal(abilities.filter((ability) => ability.temporaryActionOnly).length, 2);
  const behavior = await loadHeroBehavior('zvenko');
  assert.equal(behavior.heroId, 'zvenko');
  assert.equal(Object.keys(behavior.abilities).length, 5);
});

test('Ligne de barbelée starts a mobilization with its first drone immediately', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.players[0].ap = 1000;
  const zvenko = new Troop(game.stats.zvenko, 0, 500, 300);
  zvenko.stunned = false;
  game.board.addTroop(zvenko);
  game.players[0].units.push(zvenko);
  game.heroBehaviors.set('zvenko', await loadHeroBehavior('zvenko'));
  const card = new AbilityCard(game.abilities.zvenko_ligne_barbelee);
  game.players[0].abilityHand.cards.push(card);
  assert.equal(game.cast(card, zvenko, zvenko.x, zvenko.y), true);
  const drones = game.board.troops.filter((unit) => unit.isZvenkoDrone);
  assert.equal(drones.length, 1);
  assert.equal(zvenko.zvenkoMobilization.spawned, 1);
});

test('Envoi d’armes charges AC to the chosen donor and creates a boosted drone', async () => {
  const game = new Game();
  game.phase = 'battle';
  game.players[0].ap = 1000;
  const zvenko = new Troop(game.stats.zvenko, 0, 500, 300);
  const donor = new Troop(game.stats.rookie, 0, 540, 300);
  zvenko.stunned = false;
  donor.stunned = false;
  donor.ac = 20;
  game.board.addTroop(zvenko);
  game.board.addTroop(donor);
  game.players[0].units.push(zvenko, donor);
  game.players[0].heroDeck.cards.push(new TroopCard(game.stats.rookie));
  game.heroBehaviors.set('zvenko', await loadHeroBehavior('zvenko'));
  const start = new AbilityCard(game.abilities.zvenko_ligne_barbelee);
  game.players[0].abilityHand.cards.push(start);
  assert.equal(game.cast(start, zvenko, zvenko.x, zvenko.y), true);
  const donation = game.players[0].abilityHand.cards.find((card) => card.abilityId === 'zvenko_envoi_armes');
  assert.ok(donation);
  assert.equal(game.cast(donation, zvenko, zvenko.x, zvenko.y, { abilityChoice: donor.id }), true);
  assert.equal(donor.ac, 10);
  assert.equal(donor.effectiveAttributes.atk, donor.stats.atk * 0.5);
  assert.equal(game.board.troops.filter((unit) => unit.isZvenkoDrone).length, 2);
  assert.equal(zvenko.zvenkoMobilization.donatedHeroIds.includes(donor.id), true);
});

test('seed fractions accumulate and a seeded unit death creates individual flowers', async () => {
  const game = new Game();
  game.phase = 'battle';
  const zvenko = new Troop(game.stats.zvenko, 0, 500, 300);
  const target = new Troop(game.stats.rookie, 1, 530, 300);
  game.board.addTroop(zvenko);
  game.board.addTroop(target);
  game.players[0].units.push(zvenko);
  game.players[1].units.push(target);
  const behavior = await loadHeroBehavior('zvenko');
  game.heroBehaviors.set('zvenko', behavior);
  behavior.onDeployed(game, zvenko);

  plantSeeds(target, zvenko, 1.4);
  plantSeeds(target, zvenko, 1.8);
  const seeds = target.effects.find((effect) => effect.type === 'zvenko-seeds');
  assert.equal(seeds.amount, 3.2);
  assert.equal(seeds.stacks, 3);

  game.applyDamage(target, target.hp + 1, zvenko, { damageType: 'true' });
  assert.equal(game.board.troops.filter((unit) => unit.isZvenkoSunflower).length, 3);
  assert.equal(game.board.troops.filter((unit) => unit.isZvenkoCarcass).length, 1);
});

test('target seed penetration is capped and calculated per target', () => {
  const game = new Game();
  const target = new Troop(game.stats.rookie, 1, 500, 300);
  target.addEffect({ id: 'seeds', type: 'zvenko-seeds', amount: 100, stacks: 100 });
  const profile = {
    targetEffectPenetration: {
      effectType: 'zvenko-seeds', attribute: 'armorPenPercent', amountPerStack: 0.25,
      maximum: 20, useEffectAmount: true,
    },
  };
  assert.equal(game.targetEffectPenetrationBonus(target, profile, 'armorPenPercent'), 20);
  assert.equal(game.targetEffectPenetrationBonus(target, profile, 'magicPenPercent'), 0);
});
