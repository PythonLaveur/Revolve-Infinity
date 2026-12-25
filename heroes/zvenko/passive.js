import { HERO_STATS, PASSIVE_STATS } from '../../stats/heroes/zvenko/index.js';
import { Troop } from '../../combat/units/troop.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';
import { EFFECT_SPRITE_IMAGES } from '../../assets/heroes/effect_sprites.js';
import { edgeDistanceBetween } from '../../combat/units/stats.js';
import { movementTypeOf } from '../../combat/units/movement_mode.js';

export { HERO_STATS };
export const heroId = 'zvenko';
const seedType = 'zvenko-seeds';
const basicAttackId = 'basic-attack';
const launchId = 'zvenko_lancement_offensive';

function spawn(game, statsId, team, x, y, overrides = {}) {
  const base = game.stats[statsId];
  if (!base) return null;
  const troop = new Troop({ ...base, id: statsId }, team, x, y);
  Object.assign(troop, overrides);
  troop.summonedBy = overrides.summonedBy || null;
  if (Number.isFinite(overrides.hp)) {
    troop.hp = overrides.hp;
    troop.maxHp = overrides.hp;
  }
  troop.stunned = false;
  game.addTroop(troop, { resolve: false, registerWithPlayer: true });
  return troop;
}

export function plantSeeds(target, zvenko, amount) {
  if (!target || target.hp <= 0 || target.team === zvenko.team || !(amount > 0)) return 0;
  const id = `${heroId}-seeds-${zvenko.id}`;
  let effect = target.effects.find((active) => active.id === id);
  if (!effect) {
    effect = {
      id, type: seedType, category: 'debuff', displayLabel: 'Graines de la liberté',
      amount: 0, stacks: 0, sourceUnit: zvenko, sourceActionType: heroId,
      onUnitDeathHook: 'onZvenkoSeededUnitDeath', iconUrl: EFFECT_ICON_URLS.zvenkoSeeds,
      activeUntilRemoved: true,
    };
    target.addEffect(effect);
    effect = target.effects.find((active) => active.id === id) || effect;
  }
  effect.amount = Math.max(0, Number(effect.amount) || 0) + amount;
  effect.stacks = Math.floor(effect.amount);
  return effect.stacks;
}

function sunflowerPositions(center, count) {
  const radius = PASSIVE_STATS.flowerScatterTile * Math.sqrt(count / Math.PI);
  return Array.from({ length: count }, (_, index) => {
    const radial = radius * Math.sqrt((index + 0.5) / count);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return { x: center.x + Math.cos(angle) * radial, y: center.y + Math.sin(angle) * radial };
  });
}

function createFlowers(game, owner, point, count) {
  const stats = game.stats.zvenko_sunflower;
  if (!stats || count <= 0) return;
  let spawned = 0;
  for (const candidate of sunflowerPositions(point, count)) {
    const radius = game.collisionRadiusForStats(stats);
    const valid = (position) => position.x >= radius && position.x <= game.board.width - radius &&
      position.y >= radius && position.y <= game.board.height - radius &&
      !game.isBlockedByTerrain(position.x, position.y, radius, 'ground');
    let position = valid(candidate) ? candidate : null;
    for (let ring = 1; !position && ring <= 4; ring++) {
      const step = PASSIVE_STATS.flowerScatterTile / 4 * ring;
      for (let segment = 0; segment < 12 && !position; segment++) {
        const angle = segment * Math.PI / 6;
        const nearby = { x: candidate.x + Math.cos(angle) * step, y: candidate.y + Math.sin(angle) * step };
        if (valid(nearby)) position = nearby;
      }
    }
    if (!position) continue;
    const flower = spawn(game, 'zvenko_sunflower', owner.team, position.x, position.y, {
      isZvenkoSunflower: true, summonedBy: owner,
      expiresAtTurn: game.turns.turnNumber + PASSIVE_STATS.flowerLifetimeTurns,
    });
    if (!flower) continue;
    flower.visualIconId = 'zvenko_sunflower';
    spawned += 1;
  }
  if (spawned) game.addEvent(`${spawned} sunflower${spawned === 1 ? '' : 's'} sprouted from the seeds.`, owner.team);
}

function createCarcass(game, owner, target) {
  if (!target.stats || target.isZvenkoSunflower || target.isZvenkoCarcass || target.isDrone ||
      target.stats.isBuilding || target.stats.movementType === 'air' || target.stats.isNeutralMonster) return;
  const stats = game.stats.zvenko_carcass;
  if (!stats) return;
  const baseHp = Number(target.maxHp) || Number(target.stats.hp) || 1;
  const baseArmor = Math.max(0, Number(target.stats.armor) || 0);
  const corpse = spawn(game, 'zvenko_carcass', owner.team, target.x, target.y, {
    hp: Math.max(1, baseHp * PASSIVE_STATS.corpseHealthFraction),
    isZvenkoCarcass: true, summonedBy: owner, originalVictimMaxHp: baseHp,
    armorReserve: baseArmor * PASSIVE_STATS.corpseArmorFraction,
    expiresAtTurn: game.turns.turnNumber + PASSIVE_STATS.corpseLifetimeTurns,
  });
  if (corpse) {
    corpse.maxHp = corpse.hp;
    corpse.visualIconId = 'zvenko_carcass';
  }
}

function upkeepSunflowers(game, flower) {
  if (game.turns.currentTeam !== flower.team || flower.hp <= 0) return;
  const enemyTouching = game.board.troops.some((unit) => unit.team !== flower.team && unit.hp > 0 &&
    !unit.burrowed && movementTypeOf(unit) === 'ground' &&
    Math.hypot(unit.x - flower.x, unit.y - flower.y) <= unit.collisionRadius + flower.collisionRadius);
  if (enemyTouching) {
    flower.hp = 0;
    game.addEvent('An enemy ground unit trampled a sunflower.', flower.team);
    return;
  }
  const player = game.players[flower.team];
  player.zvenkoInkFraction = (player.zvenkoInkFraction || 0) + PASSIVE_STATS.flowerInkPerTurn;
  const wholeInk = Math.floor(player.zvenkoInkFraction + 1e-8);
  if (wholeInk > 0) {
    player.zvenkoInkFraction -= wholeInk;
    player.gainInk?.(wholeInk);
  }
}

export function onDeployed(game, zvenko) {
  if (zvenko.stats?.id !== heroId) return;
  zvenko.addEffect({
    id: `${heroId}-owner-death-${zvenko.id}`, type: 'other', activeUntilRemoved: true,
    sourceUnit: zvenko, onUnitDeathHook: 'onZvenkoOwnerDeath',
  });
}

export function onBasicAttackDamagePrepared(game, attacker, target, preMitigationDamage, profile) {
  const allyBuff = attacker.effects?.find((effect) => effect.sourceActionType === 'zvenko_hymne_patriotique');
  const zvenko = attacker?.stats?.id === heroId ? attacker : attacker?.summonedBy || allyBuff?.sourceUnit;
  if (!zvenko || zvenko.stats?.id !== heroId) return;
  const isZvenkoBasic = attacker === zvenko;
  const isAllyBasic = attacker !== zvenko && Boolean(allyBuff);
  if (!isZvenkoBasic && !isAllyBasic) return;
  const seedFraction = isZvenkoBasic ? PASSIVE_STATS.seedFraction : HERO_STATS.hymne.allySeedFraction;
  plantSeeds(target, zvenko, Math.max(0, Number(preMitigationDamage) || 0) * seedFraction);
}

export function onZvenkoSeededUnitDeath(game, owner, target, effect) {
  if (owner?.stats?.id !== heroId || effect?.type !== seedType) return;
  const count = Math.floor(Math.max(0, Number(effect.amount) || 0));
  if (count > 0) createFlowers(game, owner, { x: target.x, y: target.y }, count);
  createCarcass(game, owner, target);
}

export function onTurnEnd(game, troop) {
  if (troop.isZvenkoSunflower) upkeepSunflowers(game, troop);
}

export function onUnitDeathHook(game, owner, target, effect) {
  if (effect?.onUnitDeathHook === 'onZvenkoSeededUnitDeath') onZvenkoSeededUnitDeath(game, owner, target, effect);
  if (effect?.onUnitDeathHook === 'onZvenkoOwnerDeath') {
    for (const unit of [...game.board.troops]) {
      if (unit.summonedBy !== owner || !unit.isZvenkoDrone || unit.zvenkoDroneState === 'launched') continue;
      unit.hp = 0;
    }
    game.players[owner.team]?.abilityHand.removeTemporaryBoundToUnit(owner.id);
  }
}

export default function createPassiveBehavior() {
  return { onDeployed, onBasicAttackDamagePrepared, onZvenkoSeededUnitDeath, onUnitDeathHook, onTurnEnd };
}
