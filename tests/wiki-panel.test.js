import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.Image ||= class ImageStub { set src(_value) {} };
const { flattenMetrics, WIKI_CATALOG } = await import('../menu/wiki_panel.js');

test('Wikia catalog follows registered playable heroes and their ability stat sheets', () => {
  assert.ok(WIKI_CATALOG.heroes.length >= 18);
  assert.ok(WIKI_CATALOG.heroes.every((hero) => hero.isPlayableHero !== false));
  for (const hero of WIKI_CATALOG.heroes) {
    const abilities = WIKI_CATALOG.abilities.filter((ability) => ability.troop === hero.id && !ability.temporaryActionOnly);
    assert.ok(abilities.length >= 3, `${hero.id} should expose its three skills`);
  }
});

test('Wikia dynamically formats nested ability scaling as ratios', () => {
  const rows = flattenMetrics({
    damageType: 'magic',
    scaling: { apt: 1.5, force: 0.25 },
    radius: 42,
  });
  assert.deepEqual(rows, [
    ['Damage Type', 'magic'],
    ['Scaling · APT', '150%'],
    ['Scaling · Force', '25%'],
    ['Radius', '42'],
  ]);
});

test('Wikia catalog includes Academy, jungle monsters, wanderers and the neutral dragon', () => {
  assert.ok(WIKI_CATALOG.upgrades.length > 0);
  assert.ok(WIKI_CATALOG.monsters.some((monster) => monster.id === 'wandering_amnesty'));
  assert.ok(WIKI_CATALOG.monsters.some((monster) => monster.id === 'eternal_waiting'));
  assert.ok(WIKI_CATALOG.dragon.variants.length >= 4);
});
