import test from 'node:test';
import assert from 'node:assert/strict';
import { TROOPS } from '../stats/troops.js';
import { ABILITIES } from '../stats/abilities.js';
import { HERO_STATS } from '../stats/heroes/grande_fleur/index.js';
import { ABILITY as BASIC_RAY } from '../stats/heroes/grande_fleur/abilities/grande_fleur_arc_en_ciel_radieux.js';
import { ABILITY as LENS } from '../stats/heroes/grande_fleur/abilities/grande_fleur_refraction.js';
import { ABILITY as OVERLOAD } from '../stats/heroes/grande_fleur/abilities/grande_fleur_surcharge_prismique.js';
import { aimPrecisionMultiplier } from '../heroes/grande_fleur/passive.js';
import rayBehavior from '../heroes/grande_fleur/abilities/grande_fleur_arc_en_ciel_radieux.js';
import lensBehavior from '../heroes/grande_fleur/abilities/grande_fleur_refraction.js';
import overloadBehavior from '../heroes/grande_fleur/abilities/grande_fleur_surcharge_prismique.js';

function effectTarget(id, team, x, y) {
  return {
    id, team, x, y, hp: 1000, maxHp: 1000, armor: 0, magicResist: 0, effects: [],
    addEffect(data) {
      const current = this.effects.find((effect) => effect.id === data.id && effect.type === data.type);
      if (current && data.stacking === 'add') {
        current.stacks += data.stacks || 1;
        current.remainingTurns = data.remainingTurns;
        return current;
      }
      if (current) { Object.assign(current, data); return current; }
      const effect = { ...data };
      this.effects.push(effect);
      return effect;
    },
  };
}

test('La Grande Fleur is registered with its three abilities', () => {
  assert.ok(TROOPS.some((hero) => hero.id === 'grande_fleur' && hero.isPlayableHero && hero.isBuilding));
  assert.equal(TROOPS.some((hero) => hero.id === 'grande_fleur'), true);
  assert.equal(ABILITIES.filter((ability) => ability.troop === 'grande_fleur' && !ability.basicAttackOnly).length, 3);
  assert.ok(ABILITIES.some((ability) => ability.id === BASIC_RAY.id && ability.basicAttackOnly));
  assert.equal(HERO_STATS.buildingLifetimeTurns, 40);
  assert.ok(HERO_STATS.size > 0);
});

test('A successful Arc-en-ciel Radieux attack gains energy and applies its current slow', () => {
  const flower = { id: 'f1', energy: 0 };
  const target = effectTarget('t1', 1, 200, 200);
  const game = {
    abilities: { [BASIC_RAY.id]: BASIC_RAY },
    board: { troops: [target] },
    gainEnergy(unit, amount) { unit.energy += amount; },
  };
  rayBehavior.onBasicAttack(game, flower, target, 30, {}, [target]);
  assert.equal(flower.energy, 5);
  assert.ok(target.effects.some((effect) => effect.type === 'move-speed' && effect.multiplier < 1));
  assert.ok(target.effects.some((effect) => effect.type === 'ac-generation' && effect.multiplier < 1));
});

test('Radiance multiplies area and directional skillshot precision only inside the flower range', () => {
  const flower = { x: 100, y: 100, team: 0, attackRange: 196 };
  const caster = { team: 1 };
  assert.equal(aimPrecisionMultiplier({}, flower, { targeting: 'area' }, caster, { x: 250, y: 100 }), 0.5);
  assert.equal(aimPrecisionMultiplier({}, flower, { targeting: 'direction' }, caster, { x: 600, y: 100 }), 1);
  assert.equal(aimPrecisionMultiplier({}, flower, { targeting: 'unit' }, caster, { x: 150, y: 100 }), 1);
});

test('Refraction is a two-click placement and only charges after the orientation click', () => {
  const flower = { id: 'f1', x: 200, y: 200, team: 0, stats: { name: 'La Grande Fleur' } };
  const game = { turns: { turnNumber: 3 }, board: { visualZones: [] }, addEvent() {} };
  assert.deepEqual(lensBehavior.getCastCosts(game, flower, LENS), { apCost: 0, acCost: 0 });
  const first = lensBehavior.castAbility(game, flower, LENS, { x: 260, y: 240 });
  assert.equal(first.continueTargeting, true);
  assert.equal(lensBehavior.getCastCosts(game, flower, LENS).apCost, LENS.apCost);
  lensBehavior.castAbility(game, flower, LENS, { x: 270, y: 240 });
  assert.equal(flower.prismLenses.length, 1);
  assert.equal(flower.prismLenses[0].x, 260);
  assert.equal(flower.prismLenses[0].angle, 0);
});

test('An allied projectile crossing a lens creates a 20 percent secondary hit', () => {
  const flower = { id: 'flower', team: 0, energy: 40, prismLenses: [{
    id: 'lens', x: 50, y: 0, angle: 0, width: 84, maxSecondaryTargets: 2,
    sectorDegrees: 45, secondaryDamageFraction: 0.2,
  }], canTarget: () => true };
  const mainTarget = effectTarget('primary', 1, 100, 0);
  const secondary = effectTarget('secondary', 1, 80, 10);
  secondary.radius = 14;
  const dealt = [];
  const game = {
    board: { troops: [mainTarget, secondary], turrets: [], towers: [], visualZones: [] },
    abilities: { [LENS.id]: LENS },
    applyDamage(target, amount) { dealt.push({ target, amount }); target.hp -= amount; },
  };
  lensBehavior.onBasicAttackProjectileHitGlobal(game, flower, { team: 0 }, mainTarget, 100,
    { damageType: 'magic' }, { from: { x: 0, y: 0 }, raw: 100, damageType: 'magic', refractedLensIds: new Set() });
  assert.equal(dealt.length, 1);
  assert.equal(dealt[0].target, secondary);
  assert.equal(dealt[0].amount, 20);
});

test('Prismatic Overload uses the pre-consumption energy and counts one slow per source', () => {
  const flower = { id: 'flower', energy: 50 };
  const target = effectTarget('target', 1, 0, 0);
  target.effects.push(
    { id: 'slow-move', type: 'move-speed', multiplier: 0.5, sourceActionType: 'same-slow' },
    { id: 'slow-ac', type: 'ac-generation', multiplier: 0.5, sourceActionType: 'same-slow' },
  );
  let spent = 0;
  let hit = null;
  const game = {
    consumeEnergy(_unit, amount) { spent = amount; },
    applyDamage(_target, amount, _source, flags) { hit = { amount, flags }; },
    board: { impacts: [] },
  };
  overloadBehavior.castAbility(game, flower, OVERLOAD, { target, actionId: 'overload:1' });
  assert.equal(spent, 50);
  assert.equal(hit.amount, 350);
  assert.equal(hit.flags.damageType, 'true');
});
