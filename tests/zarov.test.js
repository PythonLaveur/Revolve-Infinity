import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../core/game.js';
import { Troop } from '../combat/units/troop.js';
import { TROOPS } from '../stats/troops.js';
import { ABILITIES } from '../stats/abilities.js';
import { loadHeroBehavior } from '../heroes/registry.js';
import { CONTROL_EFFECT_TYPES } from '../combat/effects/catalog.js';

test('Zarov is registered with three standard skills and one temporary recast', async () => {
  const zarov = TROOPS.find((unit) => unit.id === 'zarov');
  assert.ok(zarov);
  assert.equal(zarov.usesEnergy, true);
  assert.equal(zarov.startingEnergy, 0);
  const abilities = ABILITIES.filter((ability) => ability.troop === 'zarov');
  assert.deepEqual(abilities.map((ability) => ability.id).sort(), [
    'zarov_annexion_inarretable', 'zarov_breuvage_imperial',
    'zarov_breuvage_reactivation', 'zarov_rouleau_compresseur',
  ]);
  assert.equal(abilities.find((ability) => ability.id === 'zarov_breuvage_reactivation').temporaryActionOnly, true);
  const behavior = await loadHeroBehavior('zarov');
  assert.equal(behavior.heroId, 'zarov');
  assert.equal(Object.keys(behavior.abilities).length, 4);
});

test('Zarov mass is refreshed from his current effective durability', async () => {
  const game = new Game();
  const zarovStats = game.stats.zarov;
  const zarov = new Troop(zarovStats, 0, 500, 300);
  game.board.addTroop(zarov);
  const behavior = await loadHeroBehavior('zarov');
  game.heroBehaviors.set('zarov', behavior);
  behavior.onDeployed(game, zarov);
  const startingMass = zarov.mass;
  zarov.maxHp *= 2;
  game.turns.currentTeam = zarov.team;
  behavior.onTeamTurnStart(game, zarov, zarov.team);
  assert.ok(zarov.mass > startingMass);
});

test('fear is registered as a shared control and blocks basic attacks', () => {
  assert.ok(CONTROL_EFFECT_TYPES.includes('fear'));
  const game = new Game();
  game.phase = 'battle';
  const stats = TROOPS.find((unit) => unit.id === 'rookie');
  const attacker = new Troop(stats, 0, 400, 300);
  const target = new Troop(stats, 1, 430, 300);
  game.board.addTroop(attacker);
  game.board.addTroop(target);
  game.players[0].units.push(attacker);
  game.players[1].units.push(target);
  attacker.stunned = false;
  attacker.ac = attacker.stats.attackCost;
  attacker.addEffect({ type: 'fear', remainingTurns: 2 });
  const hp = target.hp;
  game.autoAttack(game.players[0]);
  assert.equal(target.hp, hp);
  assert.equal(attacker.ac, attacker.stats.attackCost);
});
