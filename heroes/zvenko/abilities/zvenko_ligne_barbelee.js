import data from '../../../stats/heroes/zvenko/abilities/zvenko_ligne_barbelee.js';
import { HERO_STATS } from '../../../stats/heroes/zvenko/index.js';
import { addLaunchCard, ensureDonationCard, resolveDroneImpacts, spawnDrone } from './drone_helpers.js';
import { edgeDistanceBetween } from '../../../combat/units/stats.js';

export const abilityId = data.id;

function beginMobilization(game, owner) {
  const mobilization = {
    startedTurn: game.turns.turnNumber, spawned: 0, waitingTurns: 0,
    launched: false, donatedHeroIds: [],
  };
  owner.zvenkoMobilization = mobilization;
  const droneStats = HERO_STATS.droneMobilization;
  const drone = spawnDrone(game, owner, owner.x, owner.y,
    owner.effectiveScalingStats.atk * droneStats.normalAtkRatio,
    owner.effectiveScalingStats.atk * droneStats.normalHpAtkRatio, 'orbit');
  if (drone) mobilization.spawned = 1;
  ensureDonationCard(game, owner, mobilization);
  if (mobilization.spawned >= droneStats.durationTurns) addLaunchCard(game, owner);
  game.addEvent('Zvenko begins mobilizing FPV drones.', owner.team);
}

export function castAbility(game, zvenko, ability) {
  if (ability.id !== abilityId) return null;
  if (zvenko.zvenkoMobilization && !zvenko.zvenkoMobilization.launched) return { handled: true };
  beginMobilization(game, zvenko);
  return { handled: true };
}

export function planTurnMovement(game, unit, deadline) {
  if (!unit.isZvenkoDrone) return null;
  const owner = unit.summonedBy;
  const settings = HERO_STATS.droneMobilization;
  if (unit.zvenkoDroneState === 'launched') {
    const target = unit.focus;
    if (!target || target.hp <= 0 || !game.board.troops.includes(target)) return { handled: true, waypoints: [] };
    return { handled: true, waypoints: game.moveAutomatically(unit, target, true, game.targetsFor(unit), deadline) };
  }
  if (!owner || owner.hp <= 0) return { handled: true, waypoints: [] };
  if (unit.zvenkoDroneState === 'supporting' && edgeDistanceBetween(unit, owner) <= settings.orbitRadius) {
    unit.zvenkoDroneState = 'orbit';
    unit.focus = null;
  }
  if (unit.zvenkoDroneState === 'supporting')
    return { handled: true, waypoints: game.moveAutomatically(unit, owner, false, [], deadline, {
      goalRadius: settings.orbitRadius, ignoreTargetEligibility: true, ignoreVisibleEnemies: true,
    }) };
  if (unit.zvenkoDroneState === 'orbit') {
    unit.zvenkoOrbitPhase = (unit.zvenkoOrbitPhase || 0) + Math.PI / 4;
    const point = { x: owner.x + Math.cos(unit.zvenkoOrbitPhase) * settings.orbitRadius,
      y: owner.y + Math.sin(unit.zvenkoOrbitPhase) * settings.orbitRadius, hp: 1, collisionRadius: 0 };
    return { handled: true, waypoints: game.moveAutomatically(unit, point, false, [], deadline, {
      goalRadius: 2, ignoreTargetEligibility: true, ignoreVisibleEnemies: true,
    }) };
  }
  return { handled: true, waypoints: [] };
}

export function onTurnEnd(game, unit) {
  if (unit.stats?.id === 'zvenko' && unit.hp > 0 && unit.zvenkoMobilization &&
      !unit.zvenkoMobilization.launched && game.turns.currentTeam === unit.team) {
    const mobilization = unit.zvenkoMobilization;
    if (game.turns.turnNumber <= mobilization.startedTurn) return;
    if (mobilization.spawned < HERO_STATS.droneMobilization.durationTurns) {
      const settings = HERO_STATS.droneMobilization;
      for (let index = 0; index < settings.dronesPerTurn && mobilization.spawned < settings.durationTurns; index++) {
        const drone = spawnDrone(game, unit, unit.x, unit.y,
          unit.effectiveScalingStats.atk * settings.normalAtkRatio,
          unit.effectiveScalingStats.atk * settings.normalHpAtkRatio, 'orbit');
        if (drone) mobilization.spawned += 1;
      }
      if (mobilization.spawned >= settings.durationTurns) addLaunchCard(game, unit);
      ensureDonationCard(game, unit, mobilization);
    } else {
      mobilization.waitingTurns += 1;
      if (mobilization.waitingTurns >= HERO_STATS.droneMobilization.waitAfterProductionTurns) {
        for (const drone of game.board.troops.filter((candidate) => candidate.isZvenkoDrone && candidate.summonedBy === unit && candidate.zvenkoDroneState !== 'launched')) drone.hp = 0;
        game.players[unit.team].abilityHand.removeTemporaryBoundToUnit(unit.id);
        unit.zvenkoMobilization = null;
      }
    }
  }
  if (unit.isZvenkoDrone && game.turns.currentTeam === unit.team && unit.summonedBy)
    resolveDroneImpacts(game, unit.summonedBy);
}

export default { abilityId, castAbility, planTurnMovement, onTurnEnd };
