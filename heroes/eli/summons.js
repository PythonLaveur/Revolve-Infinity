import { Troop } from '../../combat/units/troop.js';
import { HERO_STATS, PASSIVE_STATS, SUMMON_STATS } from '../../stats/heroes/eli/index.js';

export function dollStatsFor(owner, id) {
  const data = SUMMON_STATS.dolls;
  const apt = owner.effectiveAttributes.apt;
  return {
    id, name: data.name, icon: 'd',
    hp: Math.max(1, Math.round(apt * data.hpAptRatio)),
    force: Math.max(1, Math.round(apt * data.forceAptRatio)),
    atk: Math.max(1, Math.round(apt * data.atkAptRatio)), apt: 0,
    armor: 0, magicResist: 0, size: data.size, range: data.range,
    sight: data.sight, movement: data.movement, attackCost: data.attackCost,
    initialAC: data.initialAC, acPerTurn: data.acPerTurn,
    attackStyle: data.attackStyle, attackTypes: data.attackTypes,
    basicAttack: { damageType: 'physical', scaling: { force: data.attackForceRatio } },
    preferredTargetTag: data.preferredTargetTag, movementType: data.movementType, isMinion: true,
    isSummon: true, minionSize: data.minionSize, mass: data.mass,
    momentumConversionRate: data.momentumConversionRate, momentumMaximum: data.momentumMaximum,
    momentumDecayRate: data.momentumDecayRate, criticalChance: data.criticalChance,
    criticalDamage: data.criticalDamage, tenacity: data.tenacity, precision: data.precision,
    aggro: data.aggro, buildingDamageModifier: data.buildingDamageModifier,
  };
}

export function spawnDolls(game, owner, x, y, count = PASSIVE_STATS.dollsPerBurst, options = {}) {
  const dolls = [];
  const ids = SUMMON_STATS.dolls.ids;
  const firstAngle = Number.isFinite(options.firstAngle) ? options.firstAngle : 0;
  const startIndex = options.startIndex || 0;
  const distance = PASSIVE_STATS.dollSpawnDistance;
  for (let index = 0; index < count; index++) {
    const angle = firstAngle + (index * Math.PI * 2) / count;
    const doll = new Troop(dollStatsFor(owner, ids[(startIndex + index) % ids.length]), owner.team,
      x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
    doll.summonedBy = owner;
    doll.eliDoll = true;
    doll.dollAttackTurn = null;
    game.addTroop(doll);
    dolls.push(doll);
  }
  return dolls;
}

export function golemStatsFor(owner) {
  const data = SUMMON_STATS.golem;
  const apt = owner.effectiveAttributes.apt;
  return {
    id: data.id, name: data.name, icon: 'G',
    hp: Math.max(1, Math.round(owner.maxHp * data.hpMaxFraction)),
    force: Math.max(1, Math.round(apt * data.forceAptRatio)),
    atk: Math.max(1, Math.round(apt * data.atkAptRatio)), apt: 0,
    armor: data.armor, magicResist: data.magicResist, size: data.size,
    range: data.range, sight: data.sight, movement: data.movement,
    attackCost: data.attackCost, initialAC: data.initialAC, acPerTurn: data.acPerTurn,
    attackStyle: data.attackStyle, attackTypes: data.attackTypes,
    basicAttack: { damageType: 'physical', scaling: { force: data.attackForceRatio } },
    preferredTargetTag: data.preferredTargetTag, movementType: data.movementType, isMinion: true,
    isSummon: true, isBuilding: true, countsAsBuilding: true, mobileBuilding: true,
    bridgeClearanceRequired: data.bridgeClearanceRequired,
    minionSize: data.minionSize, buildingLifetimeTurns: data.buildingLifetimeTurns,
    tetherRange: data.tetherRange, anchorOffset: data.anchorOffset, dollSpawnIntervalTurns: data.dollSpawnIntervalTurns,
    dollSpawnOnDeath: data.dollSpawnOnDeath, disarmDamageFraction: data.disarmDamageFraction,
    disarmDurationTurns: data.disarmDurationTurns, mass: data.mass,
    momentumConversionRate: data.momentumConversionRate, momentumMaximum: data.momentumMaximum,
    momentumDecayRate: data.momentumDecayRate, criticalChance: data.criticalChance,
    criticalDamage: data.criticalDamage, tenacity: data.tenacity, precision: data.precision,
    aggro: data.aggro, buildingDamageModifier: data.buildingDamageModifier,
  };
}

export function spawnGolem(game, owner, x, y) {
  const golem = new Troop(golemStatsFor(owner), owner.team, x, y);
  golem.summonedBy = owner;
  golem.eliGolem = true;
  golem.eliGolemAnchor = { x, y };
  golem.eliGolemDamageByAttacker = new Map();
  golem.eliGolemTurns = 0;
  golem.eliGolemDeathHandled = false;
  return game.addTroop(golem, { directBuildingPlacement: true }) ? golem : null;
}

export function countLivingGolems(game, owner) {
  return game.board.troops.filter((unit) => unit.summonedBy === owner && unit.eliGolem && unit.hp > 0).length;
}
