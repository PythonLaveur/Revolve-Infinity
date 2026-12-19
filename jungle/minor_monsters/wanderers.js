import { Troop } from '../../combat/units/troop.js';
import { EffectSystem } from '../../combat/effects/system.js';
import { MOVEMENT_CONTROL_EFFECT_TYPES } from '../../combat/effects/catalog.js';
import { JUNGLE_WANDERER_TYPES } from '../../stats/monsters/index.js';
import { GAME_PARAMS } from '../../stats/constants/index.js';
import amnestyBehavior from './wandering_amnesty.js';
import catharsisBehavior from './wandering_catharsis.js';

const BEHAVIORS = {
  wandering_amnesty: amnestyBehavior,
  wandering_catharsis: catharsisBehavior,
};
const ORBIT_ARC_INTEGRATION_SEGMENTS = 32;
const ORBIT_PHASE_SEARCH_ITERATIONS = 24;

const cross = (origin, a, b) =>
  (a.x - origin.x) * (b.y - origin.y) - (a.y - origin.y) * (b.x - origin.x);

function convexHull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length <= 2) return sorted;
  const lower = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), point) <= 1e-8) lower.pop();
    lower.push(point);
  }
  const upper = [];
  for (const point of sorted.reverse()) {
    while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), point) <= 1e-8) upper.pop();
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function polygonCentroid(points) {
  let twiceArea = 0;
  let x = 0;
  let y = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    const crossValue = current.x * next.y - next.x * current.y;
    twiceArea += crossValue;
    x += (current.x + next.x) * crossValue;
    y += (current.y + next.y) * crossValue;
  }
  if (Math.abs(twiceArea) < 1e-8) {
    return points.reduce((center, point) => ({ x: center.x + point.x / points.length, y: center.y + point.y / points.length }), { x: 0, y: 0 });
  }
  return { x: x / (3 * twiceArea), y: y / (3 * twiceArea) };
}

function clipByHalfPlane(polygon, nx, ny, limit) {
  const clipped = [];
  for (let index = 0; index < polygon.length; index += 1) {
    const start = polygon[index];
    const end = polygon[(index + 1) % polygon.length];
    const startValue = nx * start.x + ny * start.y - limit;
    const endValue = nx * end.x + ny * end.y - limit;
    const startInside = startValue <= 1e-7;
    const endInside = endValue <= 1e-7;
    if (startInside) clipped.push(start);
    if (startInside === endInside) continue;
    const ratio = startValue / (startValue - endValue);
    clipped.push({
      x: start.x + (end.x - start.x) * ratio,
      y: start.y + (end.y - start.y) * ratio,
    });
  }
  return clipped;
}

function feasibleEllipseCenterRegion(polygon, scale, aspect, angle) {
  let region = polygon;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const vx = -uy;
  const vy = ux;
  for (let index = 0; index < polygon.length && region.length; index += 1) {
    const start = polygon[index];
    const end = polygon[(index + 1) % polygon.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = dy / length;
    const ny = -dx / length;
    const alongMajor = nx * ux + ny * uy;
    const alongMinor = nx * vx + ny * vy;
    const support = scale * Math.hypot(aspect * alongMajor, alongMinor);
    const limit = nx * start.x + ny * start.y - support;
    region = clipByHalfPlane(region, nx, ny, limit);
  }
  return region;
}

function largestEllipseInQuadrilateral(polygon) {
  const minX = Math.min(...polygon.map((point) => point.x));
  const maxX = Math.max(...polygon.map((point) => point.x));
  const minY = Math.min(...polygon.map((point) => point.y));
  const maxY = Math.max(...polygon.map((point) => point.y));
  const isAxisAlignedRectangle = polygon.length === 4 && polygon.every((point) =>
    (Math.abs(point.x - minX) < 1e-7 || Math.abs(point.x - maxX) < 1e-7) &&
    (Math.abs(point.y - minY) < 1e-7 || Math.abs(point.y - maxY) < 1e-7),
  );
  if (isAxisAlignedRectangle) {
    const width = maxX - minX;
    const height = maxY - minY;
    return {
      center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
      majorX: width >= height ? width / 2 : 0,
      majorY: width >= height ? 0 : height / 2,
      minorX: width >= height ? 0 : width / 2,
      minorY: width >= height ? height / 2 : 0,
    };
  }

  const maxScale = Math.hypot(
    maxX - minX,
    maxY - minY,
  );
  const evaluate = (logAspect, angle) => {
    const aspect = Math.exp(Math.max(0, Math.min(Math.log(16), logAspect)));
    let low = 0;
    let high = maxScale;
    for (let iteration = 0; iteration < 22; iteration += 1) {
      const mid = (low + high) / 2;
      if (feasibleEllipseCenterRegion(polygon, mid, aspect, angle).length) low = mid;
      else high = mid;
    }
    const centerRegion = feasibleEllipseCenterRegion(polygon, low, aspect, angle);
    if (!centerRegion.length) return null;
    return {
      area: low * low * aspect,
      center: polygonCentroid(centerRegion),
      aspect,
      minor: low,
      angle,
      logAspect,
    };
  };

  let best = null;
  let bestLogAspect = 0;
  let bestAngle = 0;
  const aspectSteps = 48;
  const angleSteps = 72;
  for (let aspectIndex = 0; aspectIndex < aspectSteps; aspectIndex += 1) {
    const logAspect = Math.log(16) * aspectIndex / (aspectSteps - 1);
    for (let angleIndex = 0; angleIndex < angleSteps; angleIndex += 1) {
      const angle = Math.PI * angleIndex / angleSteps;
      const candidate = evaluate(logAspect, angle);
      if (candidate && (!best || candidate.area > best.area)) {
        best = candidate;
        bestLogAspect = logAspect;
        bestAngle = angle;
      }
    }
  }

  let logStep = Math.log(16) / (aspectSteps - 1);
  let angleStep = Math.PI / angleSteps;
  for (let iteration = 0; iteration < 5 && best; iteration += 1) {
    for (const logOffset of [-1, 0, 1]) {
      for (const angleOffset of [-1, 0, 1]) {
        const angle = (bestAngle + angleOffset * angleStep + Math.PI) % Math.PI;
        const candidate = evaluate(bestLogAspect + logOffset * logStep, angle);
        if (candidate && candidate.area > best.area) {
          best = candidate;
          bestLogAspect = candidate.logAspect;
          bestAngle = candidate.angle;
        }
      }
    }
    logStep /= 2;
    angleStep /= 2;
  }
  if (!best) return null;
  const major = best.minor * best.aspect;
  return {
    center: best.center,
    majorX: Math.cos(best.angle) * major,
    majorY: Math.sin(best.angle) * major,
    minorX: -Math.sin(best.angle) * best.minor,
    minorY: Math.cos(best.angle) * best.minor,
  };
}

function largestEllipseInTriangle([a, b, c]) {
  const center = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const qxx = (ux * ux + vx * vx - ux * vx) / 9;
  const qxy = (ux * uy + vx * vy) / 9 - (ux * vy + vx * uy) / 18;
  const qyy = (uy * uy + vy * vy - uy * vy) / 9;
  const angle = Math.atan2(2 * qxy, qxx - qyy) / 2;
  const discriminant = Math.hypot(qxx - qyy, 2 * qxy);
  const major = Math.sqrt(Math.max(0, (qxx + qyy + discriminant) / 2));
  const minor = Math.sqrt(Math.max(0, (qxx + qyy - discriminant) / 2));
  return {
    center,
    majorX: Math.cos(angle) * major,
    majorY: Math.sin(angle) * major,
    minorX: -Math.sin(angle) * minor,
    minorY: Math.cos(angle) * minor,
  };
}

export class JungleWanderers {
  constructor(game) {
    this.game = game;
    this.creatures = [];
    this.rewardZones = [];
    this.nextZoneId = 1;
    this.orbitCacheKey = null;
    this.orbitCache = null;
    this.orbitRevision = 0;
  }

  spawn() {
    if (this.creatures.length) return;
    for (const [index, config] of JUNGLE_WANDERER_TYPES.entries()) {
      const fairy = this.createFairy(config, index, index * Math.PI);
      this.creatures.push(fairy);
      this.game.addEvent(`${config.name} began wandering the arena.`, null);
    }
  }

  createFairy(config, index, phase) {
    const fairy = new Troop(config, -1, 0, 0);
    fairy.game = this.game;
    fairy.stunned = false;
    fairy.isNeutralMonster = true;
    fairy.sprite = config.sprite;
    fairy.wanderer = { config, index, phase, targetPhase: phase, trajectory: null, trackRevision: null };
    const initial = this.pointOnOrbit(this.orbitFor(fairy), phase);
    fairy.wanderer.trackRevision = this.orbitRevision;
    fairy.x = initial.x;
    fairy.y = initial.y;
    fairy.maxHp = fairy.hp;
    fairy.damageBarHp = fairy.hp;
    fairy.damageBarUntil = 0;
    this.game.board.addTroop(fairy);
    return fairy;
  }

  get aliveCreatures() { return this.creatures.filter((creature) => creature.hp > 0); }
  behavior(fairy) { return BEHAVIORS[fairy?.stats?.id] || {}; }

  orbitFor(fairy) {
    const board = this.game.board;
    const centerY = board.height / 2;
    const anchors = [];
    const kingByTeam = new Map([0, 1].map((team) => [
      team,
      (board.towers || []).find((tower) => tower.team === team),
    ]));
    for (const team of [0, 1]) {
      const teamAnchors = [];
      const selectedTurrets = new Set();
      for (const upperLane of [true, false]) {
        // Keep the most centerward living turret in each lane.
        const lane = (board.turrets || []).filter((turret) =>
          turret.team === team && turret.hp > 0 && (turret.y < centerY) === upperLane,
        );
        lane.sort((a, b) => team === 0 ? b.x - a.x : a.x - b.x);
        if (lane[0]) {
          selectedTurrets.add(lane[0]);
          teamAnchors.push(lane[0]);
        }
      }
      if (teamAnchors.length < 2) {
        const remainingTurrets = (board.turrets || []).filter((turret) =>
          turret.team === team && turret.hp > 0 && !selectedTurrets.has(turret),
        );
        const king = kingByTeam.get(team);
        if (king?.hp > 0) remainingTurrets.push(king);
        remainingTurrets.sort((a, b) => team === 0 ? b.x - a.x : a.x - b.x);
        for (const tower of remainingTurrets.slice(0, 2 - teamAnchors.length)) teamAnchors.push(tower);
      }
      anchors.push(...teamAnchors.map(({ x, y }) => ({ x, y })));
    }
    const hull = convexHull(anchors);
    const kingCenters = [0, 1].map((team) => {
      const king = kingByTeam.get(team);
      return king ? { x: king.x, y: king.y } : {
        x: team === 0 ? board.width * 0.15 : board.width * 0.85,
        y: board.height / 2,
      };
    });
    const bridgeCenters = (board.bridges || []).map((bridge) => ({
      x: bridge.x + bridge.w / 2,
      y: bridge.y + bridge.h / 2,
    }));
    const key = JSON.stringify({ hull, kingCenters, bridgeCenters });
    if (key !== this.orbitCacheKey) {
      let orbit = null;
      if (hull.length === 3) orbit = largestEllipseInTriangle(hull);
      else if (hull.length >= 4) orbit = largestEllipseInQuadrilateral(hull);

      if (!orbit) {
        const dx = kingCenters[1].x - kingCenters[0].x;
        const dy = kingCenters[1].y - kingCenters[0].y;
        const length = Math.hypot(dx, dy) || 1;
        let bridgeDistance = 0;
        for (let first = 0; first < bridgeCenters.length; first += 1) {
          for (let second = first + 1; second < bridgeCenters.length; second += 1) {
            bridgeDistance = Math.max(bridgeDistance, Math.hypot(
              bridgeCenters[first].x - bridgeCenters[second].x,
              bridgeCenters[first].y - bridgeCenters[second].y,
            ));
          }
        }
        const halfWidth = Math.max(1, bridgeDistance ? bridgeDistance / 2 : GAME_PARAMS.arena.turretLaneOffsetY);
        orbit = {
          center: { x: (kingCenters[0].x + kingCenters[1].x) / 2, y: (kingCenters[0].y + kingCenters[1].y) / 2 },
          majorX: dx / 2,
          majorY: dy / 2,
          minorX: -dy / length * halfWidth,
          minorY: dx / length * halfWidth,
        };
      }
      this.orbitCacheKey = key;
      this.orbitCache = orbit;
      this.orbitRevision += 1;
    }
    const orbit = this.orbitCache;
    fairy.wanderer.trajectory = orbit;
    return orbit;
  }

  pointOnOrbit(orbit, phase) {
    return {
      x: orbit.center.x + orbit.majorX * Math.cos(phase) + orbit.minorX * Math.sin(phase),
      y: orbit.center.y + orbit.majorY * Math.cos(phase) + orbit.minorY * Math.sin(phase),
    };
  }

  projectPhaseOnOrbit(orbit, point) {
    const sampleCount = 128;
    const step = Math.PI * 2 / sampleCount;
    let bestPhase = 0;
    let bestDistanceSquared = Infinity;
    const distanceSquaredAt = (phase) => {
      const projected = this.pointOnOrbit(orbit, phase);
      return (projected.x - point.x) ** 2 + (projected.y - point.y) ** 2;
    };
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const phase = sample * step;
      const distanceSquared = distanceSquaredAt(phase);
      if (distanceSquared < bestDistanceSquared) {
        bestPhase = phase;
        bestDistanceSquared = distanceSquared;
      }
    }

    let low = bestPhase - step;
    let high = bestPhase + step;
    for (let iteration = 0; iteration < 20; iteration += 1) {
      const left = low + (high - low) / 3;
      const right = high - (high - low) / 3;
      if (distanceSquaredAt(left) <= distanceSquaredAt(right)) high = right;
      else low = left;
    }
    const phase = (low + high) / 2;
    return { phase, distance: Math.sqrt(distanceSquaredAt(phase)) };
  }

  orbitArcLength(orbit, startPhase, phaseDistance) {
    const majorRadius = Math.hypot(orbit.majorX, orbit.majorY);
    const minorRadius = Math.hypot(orbit.minorX, orbit.minorY);
    const segmentWidth = phaseDistance / ORBIT_ARC_INTEGRATION_SEGMENTS;
    const speedAt = (phase) => Math.hypot(majorRadius * Math.sin(phase), minorRadius * Math.cos(phase));
    let weightedSpeed = speedAt(startPhase) + speedAt(startPhase + phaseDistance);
    for (let index = 1; index < ORBIT_ARC_INTEGRATION_SEGMENTS; index += 1) {
      const weight = index % 2 === 0 ? 2 : 4;
      weightedSpeed += weight * speedAt(startPhase + segmentWidth * index);
    }
    return weightedSpeed * segmentWidth / 3;
  }

  orbitPhaseAfterDistance(orbit, startPhase, distance) {
    if (distance <= 0) return startPhase;
    const circumference = this.orbitArcLength(orbit, startPhase, Math.PI * 2);
    if (circumference <= 0) return startPhase;
    const fullLaps = Math.floor(distance / circumference);
    const remainingDistance = distance - fullLaps * circumference;
    let low = 0;
    let high = Math.PI * 2;
    for (let iteration = 0; iteration < ORBIT_PHASE_SEARCH_ITERATIONS; iteration += 1) {
      const middle = (low + high) / 2;
      if (this.orbitArcLength(orbit, startPhase, middle) < remainingDistance) low = middle;
      else high = middle;
    }
    return startPhase + fullLaps * Math.PI * 2 + (low + high) / 2;
  }

  move(fairy) {
    const state = fairy.wanderer;
    if (fairy.hp <= 0) return;
    if (fairy.stunned || fairy.effects.some((effect) => MOVEMENT_CONTROL_EFFECT_TYPES.includes(effect.type))) {
      fairy.waypoints = [];
      return;
    }
    const orbit = this.orbitFor(fairy);
    const trackChanged = state.trackRevision !== this.orbitRevision;
    if (trackChanged) {
      fairy.waypoints = [];
      state.trackRevision = this.orbitRevision;
      state.isOffTrack = true;
      return;
    }
    if (fairy.isMoving()) return;

    const projection = this.projectPhaseOnOrbit(orbit, fairy);
    state.isOffTrack = projection.distance > Math.max(8, fairy.collisionRadius * 0.5);
    state.phase = projection.phase;
    const movementDistance = fairy.effectiveAttributes?.movement ?? fairy.stats.movement;
    state.targetPhase = this.orbitPhaseAfterDistance(orbit, projection.phase, movementDistance);
    const target = this.pointOnOrbit(orbit, state.targetPhase);
    const start = { x: fairy.x, y: fairy.y, movement: fairy.movementRemaining };
    fairy.movementRemaining = fairy.stats.movement;
    const waypoints = this.game.moveAutomatically(fairy, { ...target, hp: 1, name: `${fairy.stats.name} orbit point`, collisionRadius: 0 }, false, [],
      (globalThis.performance?.now?.() ?? Date.now()) + GAME_PARAMS.jungle.fairyPathfindingBudgetMs,
      { goalRadius: 4, ignoreTargetEligibility: true, ignoreVisibleEnemies: true });
    fairy.x = start.x;
    fairy.y = start.y;
    fairy.movementRemaining = start.movement;
    if (waypoints.length) fairy.waypoints = waypoints;
  }

  tick() {
    for (let index = 0; index < this.creatures.length; index += 1) {
      const fairy = this.creatures[index];
      if (fairy.hp > 0) {
        this.move(fairy);
        continue;
      }
      if (fairy.wanderer.respawnAtTurn > this.game.turns.turnNumber) continue;
      const reborn = this.createFairy(fairy.stats, index, this.respawnPhase(fairy));
      this.creatures[index] = reborn;
      this.game.addEvent(`${reborn.stats.name} has returned to the arena.`, null);
    }
    for (const zone of this.rewardZones) {
      if (zone.createdAtTurn < this.game.turns.turnNumber) zone.remainingTurns -= 1;
    }
    this.rewardZones = this.rewardZones.filter((zone) => zone.remainingTurns > 0);
  }

  onDeath(fairy, killer) {
    if (!fairy?.wanderer || fairy.wandererDeathHandled) return false;
    fairy.wandererDeathHandled = true;
    fairy.wanderer.deathPosition = { x: fairy.x, y: fairy.y };
    fairy.wanderer.deathTrajectory = this.orbitFor(fairy);
    fairy.wanderer.respawnAtTurn = this.game.turns.turnNumber + GAME_PARAMS.jungle.fairyRespawnDelayTurns;
    this.behavior(fairy).onDeath?.({ system: this, fairy, killer });
    return true;
  }

  farthestPointFrom(origin, fairy) {
    const orbit = this.orbitFor(fairy);
    let best = { phase: fairy.wanderer.targetPhase + Math.PI, distance: -Infinity };
    const sampleCount = 256;
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const phase = sample / sampleCount * Math.PI * 2;
      const point = this.pointOnOrbit(orbit, phase);
      const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
      if (distance > best.distance) best = { phase, distance };
    }
    return best;
  }

  respawnPhase(fairy) {
    const currentOrbit = this.orbitFor(fairy);
    const deathOrbit = fairy.wanderer.deathTrajectory;
    const sameTrack = deathOrbit && ['center', 'majorX', 'majorY', 'minorX', 'minorY'].every((key) => {
      if (key === 'center') return Math.hypot(currentOrbit.center.x - deathOrbit.center.x, currentOrbit.center.y - deathOrbit.center.y) < 0.01;
      return Math.abs(currentOrbit[key] - deathOrbit[key]) < 0.01;
    });
    if (!sameTrack) return this.farthestPointFrom(fairy.wanderer.deathPosition, fairy).phase;

    let nearest = { phase: fairy.wanderer.targetPhase, distance: Infinity };
    const sampleCount = 256;
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const phase = sample / sampleCount * Math.PI * 2;
      const point = this.pointOnOrbit(deathOrbit, phase);
      const distance = Math.hypot(point.x - fairy.wanderer.deathPosition.x, point.y - fairy.wanderer.deathPosition.y);
      if (distance < nearest.distance) nearest = { phase, distance };
    }
    return nearest.phase + Math.PI;
  }

  createWandererRewardZone(fairy, killer) {
    if (killer?.team !== 0 && killer?.team !== 1) return null;
    const config = fairy.stats.rewardZone;
    const zone = {
      id: `jungle-reward-${this.nextZoneId++}`,
      behaviorId: fairy.stats.id,
      type: config.id,
      config,
      team: killer.team,
      x: fairy.x,
      y: fairy.y,
      radius: GAME_PARAMS.arena.tileSize * config.radiusTiles,
      remainingTurns: config.durationTurns,
      createdAtTurn: this.game.turns.turnNumber,
      triggeredUnitIds: new Set(),
      previousInsideIds: new Set(),
    };
    this.rewardZones.push(zone);
    this.game.addEvent(`${config.name} created by ${killer.stats.name}.`, killer.team);
    return zone;
  }

  updateRewardZones() {
    for (const zone of this.rewardZones) {
      const nowInside = new Set(this.game.board.troops
        .filter((unit) => unit.hp > 0 && !unit.burrowed &&
          Math.hypot(unit.x - zone.x, unit.y - zone.y) <= zone.radius + unit.collisionRadius)
        .map((unit) => unit.id));
      for (const unit of this.game.board.troops) {
        if (unit.team !== zone.team || unit.hp <= 0 || !nowInside.has(unit.id) ||
          zone.previousInsideIds.has(unit.id) || zone.triggeredUnitIds.has(unit.id)) continue;
        zone.triggeredUnitIds.add(unit.id);
        this.behaviorById(zone.behaviorId).onAllyEntry?.({ system: this, zone, unit });
      }
      zone.previousInsideIds = nowInside;
    }
  }

  behaviorById(id) { return BEHAVIORS[id] || {}; }

  reduceControlEffects(unit, turns) {
    EffectSystem.reduceControlDurations(unit, turns, (effect) =>
      this.game.applyHeroHook(effect.sourceUnit || unit, 'onEffectExpired', unit, effect));
  }

  explodeForWandererZone(zone, enteringUnit) {
    const rawDamage = this.deploymentCostShareOf(enteringUnit) * zone.config.explosionDamagePerInk;
    if (rawDamage <= 0) return;
    const explosionRadius = GAME_PARAMS.arena.tileSize * zone.config.explosionRadiusTiles;
    const targets = this.game.board.troops.filter((target) =>
      target.hp > 0 && target.team !== zone.team && target.team >= 0 &&
      Math.hypot(target.x - enteringUnit.x, target.y - enteringUnit.y) <= explosionRadius + target.collisionRadius);
    for (const target of targets) {
      this.game.applyDamage(target, rawDamage, enteringUnit, { damageType: 'true' });
    }
    this.game.board.areaEffects.push({
      kind: 'fairy-explosion',
      x: enteringUnit.x,
      y: enteringUnit.y,
      radius: explosionRadius,
      color: zone.config.color,
      duration: 0.8,
      remainingSeconds: 0.8,
    });
  }

  deploymentCostShareOf(unit) {
    let owner = unit;
    const visited = new Set();
    while (owner && Number.isFinite(owner.stats?.inkCost) === false && owner.summonedBy && !visited.has(owner)) {
      visited.add(owner);
      owner = owner.summonedBy;
    }
    const cost = Math.max(0, Number(owner?.stats?.inkCost) || 0);
    const memberCount = Math.max(1, Number(owner?.stats?.squadSize) ||
      (unit.squadId ? this.game.board.troops.filter((member) => member.squadId === unit.squadId).length : 1));
    return cost / memberCount;
  }

  activeZonesFor(unit) {
    return this.rewardZones.filter((zone) => zone.team !== unit.team && unit.hp > 0 &&
      Math.hypot(unit.x - zone.x, unit.y - zone.y) <= zone.radius + unit.collisionRadius);
  }

  penetrationPenaltyFor(unit, attribute) {
    return this.rewardZones.reduce((penalty, zone) =>
      zone.team !== unit.team && Math.hypot(unit.x - zone.x, unit.y - zone.y) <= zone.radius + unit.collisionRadius
        ? penalty + (zone.config[attribute] || 0)
        : penalty, 0);
  }

  rewardZoneDefenseMultiplierFor(unit, attribute) {
    return this.activeZonesFor(unit).reduce((multiplier, zone) =>
      multiplier * (1 - Math.max(0, Math.min(100, zone.config[attribute] || 0)) / 100), 1);
  }

  get trajectoryDisplay() {
    return this.aliveCreatures.map((fairy) => ({ fairy, ...this.orbitFor(fairy) }));
  }
}
