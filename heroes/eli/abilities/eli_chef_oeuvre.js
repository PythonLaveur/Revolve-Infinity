import { HERO_STATS, SUMMON_STATS } from '../../../stats/heroes/eli/index.js';
import { spawnDolls, spawnGolem, countLivingGolems } from '../summons.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = 'eli_chef_oeuvre';

export function validateAbility(game, eli, _data, _target, _card, x, y) {
  if (countLivingGolems(game, eli))
    return { valid: false, message: 'Eli can have only one Supreme Automaton at a time.' };
  const placement = game.planDirectBuildingPlacement(eli.team, x, y, SUMMON_STATS.golem, { respectInhibition: false });
  return placement.valid
    ? { valid: true }
    : { valid: false, message: 'Choose a clear position where the automaton and displaced units can fit.' };
}

export function castAbility(game, eli, _data, context) {
  const golem = spawnGolem(game, eli, context.x, context.y);
  if (!golem) return { handled: true };
  const anchorDistance = golem.stats.anchorOffset;
  golem.eliGolemAnchor = {
    x: golem.x - Math.cos(eli.facing || 0) * anchorDistance,
    y: golem.y - Math.sin(eli.facing || 0) * anchorDistance,
  };
  for (const turret of game.board.turrets.filter((item) => item.team === eli.team)) {
    const affinity = turret.effects.find((effect) => effect.id === `eli-mechanical-affinity-${eli.id}`);
    if (affinity) affinity.remainingTurns += 2;
    const conversion = turret.effects.find((effect) => effect.id === `eli-mechanical-affinity-damage-${eli.id}`);
    if (conversion) conversion.remainingTurns += 2;
  }
  game.addEvent(`${eli.stats.name} summoned the Supreme Automaton.`, eli.team);
  return { handled: true };
}

function tetherPath(game, golem, deadline) {
  const anchor = golem.eliGolemAnchor;
  if (!anchor) return { handled: true, waypoints: [] };
  const enemies = game.targetsFor(golem);
  golem.validateFocus(enemies);
  if (!golem.focus) golem.updateFocus(enemies);
  const focus = golem.focus;
  const distanceFromAnchor = Math.hypot(golem.x - anchor.x, golem.y - anchor.y);
  const leashRecoveryTarget = distanceFromAnchor > golem.stats.tetherRange
    ? {
      x: anchor.x + ((golem.x - anchor.x) / distanceFromAnchor) * (golem.stats.tetherRange - 1),
      y: anchor.y + ((golem.y - anchor.y) / distanceFromAnchor) * (golem.stats.tetherRange - 1),
      hp: 1,
      collisionRadius: 0,
      type: 'golem-tether-anchor',
    }
    : null;
  const target = leashRecoveryTarget || focus;
  if (!target || (!leashRecoveryTarget && golem.attackDistanceTo(target) <= golem.attackRange))
    return { handled: true, waypoints: [] };

  const start = { x: golem.x, y: golem.y };
  const startingBudget = golem.movementRemaining;
  const route = game.moveAutomatically(golem, target, !leashRecoveryTarget, enemies, deadline,
    leashRecoveryTarget ? { ignoreTargetEligibility: true, ignoreVisibleEnemies: true } : {});
  let current = start;
  const waypoints = [];
  const tetherRange = golem.stats.tetherRange;
  for (const point of route) {
    const inside = (t) => {
      const x = current.x + (point.x - current.x) * t;
      const y = current.y + (point.y - current.y) * t;
      return Math.hypot(x - anchor.x, y - anchor.y) <= tetherRange;
    };
    if (inside(1)) {
      current = { x: point.x, y: point.y };
      waypoints.push(current);
      continue;
    }
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 22; iteration++) {
      const middle = (low + high) / 2;
      if (inside(middle)) low = middle;
      else high = middle;
    }
    if (low > 0.001) {
      current = { x: current.x + (point.x - current.x) * low, y: current.y + (point.y - current.y) * low };
      waypoints.push(current);
    }
    break;
  }
  const spent = waypoints.reduce((total, point, index) => {
    const from = index ? waypoints[index - 1] : start;
    return total + game.movementCostForSegment(golem, from, point);
  }, 0);
  golem.x = start.x;
  golem.y = start.y;
  golem.movementRemaining = Math.max(0, startingBudget - spent / Math.max(0.01, golem.movementSpeedMultiplier));
  return { handled: true, waypoints };
}

export function planTurnMovement(game, unit, deadline) {
  if (!unit.eliGolem) return undefined;
  return tetherPath(game, unit, deadline);
}

export function onTurnEnd(game, unit) {
  if (!unit.eliGolem || unit.hp <= 0) return;
  unit.eliGolemTurns = (unit.eliGolemTurns || 0) + 1;
  if (unit.eliGolemTurns % unit.stats.dollSpawnIntervalTurns === 0)
    spawnDolls(game, unit.summonedBy, unit.x, unit.y, 1, { firstAngle: Math.PI / 3 });
}

export function onAttacked(game, _eli, target, source, incomingDamage) {
  if (!target?.eliGolem || target.hp <= 0 || !source || source.team === target.team || !(incomingDamage > 0)) return;
  target.eliGolemDamageByAttacker ||= new Map();
  const total = (target.eliGolemDamageByAttacker.get(source.id) || 0) + incomingDamage;
  target.eliGolemDamageByAttacker.set(source.id, total);
  const threshold = target.maxHp * target.stats.disarmDamageFraction;
  if (total <= threshold || target.eliGolemDisarmedAttackers?.has(source.id)) return;
  target.eliGolemDisarmedAttackers ||= new Set();
  target.eliGolemDisarmedAttackers.add(source.id);
  source.addEffect({
    id: `${abilityId}-disarm-${target.id}-${source.id}`,
    type: 'disarm',
    remainingTurns: target.stats.disarmDurationTurns,
    sourceUnit: target,
    sourceActionType: abilityId,
    displayLabel: 'Disarmed by Supreme Automaton',
  });
  game.addEvent(`${source.stats?.name || 'An enemy'} was disarmed by the Supreme Automaton.`, target.team);
}

export function onHealthDamage(game, eli, target) {
  if (!target?.eliGolem || target.hp > 0 || target.eliGolemDeathHandled) return;
  target.eliGolemDeathHandled = true;
  if (eli.stats.id !== HERO_STATS.id || target.summonedBy !== eli) return;
  spawnDolls(game, eli, target.x, target.y, target.stats.dollSpawnOnDeath);
}

export default { abilityId, validateAbility, castAbility, planTurnMovement, onTurnEnd, onAttacked, onHealthDamage };
