import { AbilityCard } from '../../../resources/cards/ability_card.js';
import { Troop } from '../../../combat/units/troop.js';
import { collisionRadiusOf, edgeDistanceBetween, RADIUS_PER_SIZE } from '../../../combat/units/stats.js';
import { movementTypeOf } from '../../../combat/units/movement_mode.js';

export const abilityId = 'medhi_tout_feu_tout_flamme';
const LINK_ID = 'medhi_transfusion';

export function validateAbility(game, medhi, data, _target, _card, x, y) {
  if (data.id !== abilityId) return;
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x - medhi.x, y - medhi.y) > data.castRange)
    return { valid: false, message: `Choisis une zone à moins de ${data.castRange} unités.` };
  return game.isPathSegmentClear({ x: medhi.x, y: medhi.y }, { x, y }, medhi, game.board.troops)
    ? { valid: true }
    : { valid: false, message: 'Le trajet est bloqué par le terrain.' };
}

function pointSegmentDistance(point, start, end) {
  const dx = end.x - start.x, dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)) : 0;
  return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
}

function ambulancePath(game, medhi, start, end, data) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return [];
  const normal = { x: -dy / distance, y: dx / distance };
  const segments = Math.max(2, Math.ceil(distance / data.zigzagStepLength));
  const points = [];
  for (let index = 1; index < segments; index++) {
    const progress = index / segments;
    const offset = (index % 2 ? 1 : -1) * data.zigzagAmplitude;
    points.push({
      x: start.x + dx * progress + normal.x * offset,
      y: start.y + dy * progress + normal.y * offset,
    });
  }
  points.push(end);
  let previous = start;
  for (const point of points) {
    if (!game.isPathSegmentClear(previous, point, medhi, [medhi])) return [end];
    previous = point;
  }
  return points;
}

function passengerSeatPosition(medhi, data) {
  const angle = medhi.facing + Math.PI / 2;
  return {
    x: medhi.x + Math.cos(angle) * data.passengerSeatOffset,
    y: medhi.y + Math.sin(angle) * data.passengerSeatOffset,
  };
}

function createAmbulanceWreck(game, medhi, data, position) {
  const hp = Math.max(1, Math.round(medhi.maxHp * data.wreckHpMultiplier));
  const stats = {
    id: 'medhi_ambulance_wreck', name: 'Crashed ambulance', icon: '✚',
    isDestructibleObstacle: true, detourThresholdTurns: 4,
    blocksMovementForTeams: [0, 1], blocksMovementTypes: ['ground'],
    hp, force: 0, atk: 0, apt: 0, armor: 0, magicResist: 0,
    movement: 0, range: 0, sight: 0, attackStyle: 'none', attackTypes: [],
    attackCost: 0, initialAC: 0, acPerTurn: 0,
    size: data.wreckCollisionRadius / RADIUS_PER_SIZE,
    collisionShape: { type: 'capsule', length: data.ambulanceLength, width: data.ambulanceWidth },
    mass: data.wreckMass, aggro: 1, criticalChance: 0, criticalDamage: 0, tenacity: 0,
    isBuilding: false, isMinion: false, isSummon: false, isNeutralMonster: false,
    visuals: {
      bodySpriteKey: 'medhiAmbulanceWreck',
      bodySpriteWidth: data.ambulanceLength,
      bodySpriteHeight: data.ambulanceWidth,
    },
    color: '#8a8e97',
  };
  const wreck = new Troop(stats, -1, position.x, position.y);
  wreck.game = game;
  wreck.directTargetable = false;
  wreck.areaDamageable = true;
  wreck.isAmbulanceWreck = true;
  wreck.isPhysicalObstacle = true;
  wreck.blocksMovementForTeams = stats.blocksMovementForTeams;
  wreck.blocksMovementTypes = stats.blocksMovementTypes;
  wreck.facing = medhi.facing;
  wreck.expiresAtTurn = game.turns.turnNumber + data.wreckDurationTurns;
  game.board.addTroop(wreck);
  const push = game.resolveDeploymentPushes([wreck], { timeLimitMs: 1000 });
  if (!push.success) {
    const fallback = game.findNearestTerrainPosition(wreck);
    if (fallback) {
      wreck.x = fallback.x;
      wreck.y = fallback.y;
      game.resolveDeploymentPushes([wreck], { timeLimitMs: 1000 });
    }
  }
  return wreck;
}

export function castAbility(game, medhi, data, context) {
  if (data.id !== abilityId) return;
  const start = { x: medhi.x, y: medhi.y };
  let end = { x: context.x, y: context.y };
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  if (distance > data.castRange) {
    end = { x: start.x + (end.x - start.x) * data.castRange / distance, y: start.y + (end.y - start.y) * data.castRange / distance };
  }
  if (!game.isPathSegmentClear(start, end, medhi, game.board.troops)) return { handled: true };
  medhi.medhiDashAbilityId = abilityId;
  medhi.medhiDashStart = start;
  medhi.medhiDashEnd = end;
  medhi.medhiDashHitIds = new Set();
  medhi.medhiAmbulancePhase = 'starting';
  medhi.medhiAmbulanceStartupRemaining = data.startupDurationSeconds;
  medhi.medhiAmbulanceStartupElapsed = 0;
  medhi.medhiAmbulanceWidth = data.ambulanceLength;
  medhi.medhiAmbulanceHeight = data.ambulanceWidth;
  medhi.medhiImpactHitEnemy = false;
  medhi.medhiPassenger = game.board.troops.filter((unit) => unit !== medhi && unit.hp > 0 &&
    (unit.isMinion || unit.isSummon || unit.stats?.isMinion || unit.stats?.isSummon) &&
    edgeDistanceBetween(medhi, unit) <= data.passengerRange)
    .sort((a, b) => edgeDistanceBetween(medhi, a) - edgeDistanceBetween(medhi, b))[0] || null;
  if (medhi.medhiPassenger) {
    medhi.medhiPassengerStart = { x: medhi.medhiPassenger.x, y: medhi.medhiPassenger.y };
    medhi.medhiPassenger.ignoreUnitCollisions = true;
    medhi.medhiPassenger.waypoints = [];
  }
  medhi.facing = Math.atan2(end.y - start.y, end.x - start.x);
  medhi.waypoints = [];
  medhi.ignoreUnitCollisions = false;
  medhi.resolveUnitCollisionsOnStop = false;
  medhi.medhiAmbulanceActive = true;
  return { handled: true };
}

export function onFrameUpdate(game, medhi, _moveStep, dt) {
  if (medhi.medhiDashAbilityId !== abilityId) return false;
  const data = game.abilities[abilityId];
  if (medhi.medhiAmbulancePhase === 'starting') {
    medhi.medhiAmbulanceStartupElapsed += dt;
    medhi.medhiAmbulanceStartupRemaining = Math.max(0,
      data.startupDurationSeconds - medhi.medhiAmbulanceStartupElapsed);
    if (medhi.medhiPassenger?.hp > 0) {
      const seat = passengerSeatPosition(medhi, data);
      const progress = Math.min(1, medhi.medhiAmbulanceStartupElapsed / data.startupDurationSeconds);
      medhi.medhiPassenger.x = medhi.medhiPassengerStart.x + (seat.x - medhi.medhiPassengerStart.x) * progress;
      medhi.medhiPassenger.y = medhi.medhiPassengerStart.y + (seat.y - medhi.medhiPassengerStart.y) * progress;
    }
    if (medhi.medhiAmbulanceStartupRemaining <= 0) {
      medhi.medhiAmbulancePhase = 'driving';
      medhi.waypoints = ambulancePath(game, medhi, medhi.medhiDashStart, medhi.medhiDashEnd, data);
      medhi.ignoreUnitCollisions = true;
      medhi.resolveUnitCollisionsOnStop = true;
    }
    return true;
  }
  if (medhi.medhiAmbulancePhase === 'driving' && medhi.isMoving()) {
    medhi.updateMovement(data.ambulanceSpeedUnitsPerSecond * dt);
    return true;
  }
  return false;
}

export function onPostMovementFrame(game, medhi, starts) {
  if (medhi.medhiDashAbilityId !== abilityId || medhi.medhiAmbulancePhase !== 'driving') return;
  const start = starts.get(medhi) || medhi.medhiDashStart;
  const end = { x: medhi.x, y: medhi.y };
  const passenger = medhi.medhiPassenger;
  if (passenger && passenger.hp > 0) {
    const seat = passengerSeatPosition(medhi, game.abilities[abilityId]);
    passenger.x = seat.x;
    passenger.y = seat.y;
  }
  const data = game.abilities[abilityId];
  for (const target of game.board.troops) {
    if (target === medhi.medhiPassenger || target.team === medhi.team || target.hp <= 0 || target.burrowed || target.isUntargetable ||
        movementTypeOf(target) !== 'ground' || medhi.medhiDashHitIds.has(target.id)) continue;
    if (pointSegmentDistance(target, start, end) > data.dashCollisionCorridorWidth / 2 + collisionRadiusOf(target)) continue;
    medhi.medhiDashHitIds.add(target.id);
    game.damageWithAbility(data, medhi, target, { ranged: false });
  }
}

function areaTargets(game, medhi, data, center, includeSelf = false) {
  const units = [...game.board.troops, ...game.board.turrets, ...game.board.towers];
  const dragon = game.neutralDragonTargetFor?.(medhi.team);
  if (dragon) units.push(dragon);
  return units.filter((unit) => (includeSelf || unit !== medhi) && unit.hp > 0 &&
    unit.team !== medhi.team && !unit.burrowed && !unit.isUntargetable &&
    Math.hypot(unit.x - center.x, unit.y - center.y) <= data.radius + collisionRadiusOf(unit));
}

export function onDashComplete(game, medhi) {
  if (medhi.medhiDashAbilityId !== abilityId) return;
  const data = game.abilities[abilityId];
  const center = { x: medhi.x, y: medhi.y };
  game.board.impacts.push({
    kind: 'medhi-ambulance-explosion',
    x: center.x,
    y: center.y,
    radius: data.radius,
    duration: data.impactVisualDurationSeconds,
    remainingSeconds: data.impactVisualDurationSeconds,
  });
  game.showDamageArea({ ...center, radius: data.radius, team: medhi.team });
  const targets = areaTargets(game, medhi, data, center);
  medhi.medhiImpactHitEnemy = targets.some((unit) => unit.team !== medhi.team);
  for (const target of targets) game.damageWithAbility(data, medhi, target, { ranged: true });
  game.damageWithAbility(data, medhi, medhi, { ranged: true });
  if (medhi.medhiPassenger?.hp > 0) {
    if (!targets.includes(medhi.medhiPassenger))
      game.damageWithAbility(data, medhi, medhi.medhiPassenger, { ranged: true });
    medhi.medhiPassenger.ignoreUnitCollisions = false;
    game.resolveDeploymentPushes([medhi.medhiPassenger], { timeLimitMs: 1000 });
  }
  createAmbulanceWreck(game, medhi, data, center);
  const card = new AbilityCard(game.abilities[LINK_ID]);
  card.expiresWithUnitId = medhi.id;
  card.expiresAtTurn = game.turns.turnNumber + data.linkActionExpiryTurns;
  game.players[medhi.team].abilityHand.addTemporary(card);
  medhi.medhiDashAbilityId = null;
  medhi.medhiDashStart = null;
  medhi.medhiDashEnd = null;
  medhi.medhiDashHitIds = null;
  medhi.medhiAmbulanceActive = false;
  medhi.medhiAmbulancePhase = null;
  medhi.medhiAmbulanceStartupRemaining = 0;
  medhi.medhiAmbulanceStartupElapsed = 0;
  medhi.medhiAmbulanceWidth = 0;
  medhi.medhiAmbulanceHeight = 0;
  medhi.ignoreUnitCollisions = false;
  medhi.medhiPassenger = null;
  medhi.medhiPassengerStart = null;
}

export default { abilityId, validateAbility, castAbility, onFrameUpdate, onPostMovementFrame, onDashComplete };
