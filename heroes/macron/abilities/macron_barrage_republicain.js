export const abilityId = 'macron_barrage_republicain';

function isInsideHex(center, radius, point) {
  const dx = Math.abs(point.x - center.x);
  const dy = Math.abs(point.y - center.y);
  return dx <= radius && dy <= Math.sqrt(3) * radius / 2 && Math.sqrt(3) * dx + dy <= Math.sqrt(3) * radius;
}

function distanceToHexEdge(radius, angle) {
  const sideNormal = Math.PI / 6 + Math.round((angle - Math.PI / 6) / (Math.PI / 3)) * Math.PI / 3;
  return radius * Math.cos(Math.PI / 6) / Math.cos(angle - sideNormal);
}

function pushUnitToArenaEdge(game, unit, center, arenaRadius, fallbackAngle) {
  if (
    unit.stats?.isBuilding || unit.isBuilding || unit.immovable === true ||
    unit.stats?.immovable === true || unit.canBeDisplaced === false ||
    unit.stats?.canBeDisplaced === false || unit.stats?.displacementImmune === true
  ) return;
  if (!isInsideHex(center, arenaRadius, unit)) return;

  const dx = unit.x - center.x;
  const dy = unit.y - center.y;
  const distance = Math.hypot(dx, dy);
  const angle = distance > 0.001 ? Math.atan2(dy, dx) : fallbackAngle;
  const safeRadius = Math.max(0, arenaRadius - unit.collisionRadius);
  const edgeDistance = distanceToHexEdge(safeRadius, angle);
  if (distance >= edgeDistance - 0.5) return;

  const destination = {
    x: center.x + Math.cos(angle) * edgeDistance,
    y: center.y + Math.sin(angle) * edgeDistance,
  };
  let low = 0;
  let high = 1;
  let furthest = { x: unit.x, y: unit.y };
  for (let iteration = 0; iteration < 16; iteration++) {
    const ratio = (low + high) / 2;
    const candidate = {
      x: unit.x + (destination.x - unit.x) * ratio,
      y: unit.y + (destination.y - unit.y) * ratio,
    };
    if (game.canMoveSegment(unit, candidate, unit)) {
      low = ratio;
      furthest = candidate;
    } else high = ratio;
  }
  if (low <= 0.01) return;
  unit.waypoints = [];
  unit.knockbackWaypoints = [furthest];
  unit.facing = angle;
}

function clearArena(game, arena) {
  if (!arena) return;
  game.board.boundaryZones = (game.board.boundaryZones || []).filter((zone) => zone.id !== `${abilityId}:${arena.macronId}`);
  if (game.board.macronArena === arena) game.board.macronArena = null;
}

export function castAbility(game, macron, data, context) {
  if (data.id !== abilityId) return;
  macron.macronArenaActionId = abilityId;
  macron.macronArenaTarget = context.target;
  macron.isUntargetable = true;
  macron.macronUntargetableUntil = Date.now() + data.briefUntargetableSeconds * 1000;
  macron.ignoreUnitCollisions = true;
  macron.ignoreObstaclesDuringDash = true;
  macron.resolveUnitCollisionsOnStop = true;
  macron.waypoints = context.dashPath.slice(1);
  macron.dashingTo = null;
  return { handled: true };
}

export function onDashComplete(game, macron) {
  if (macron.macronArenaActionId !== abilityId) return;
  const data = game.abilities[abilityId];
  const target = macron.macronArenaTarget;
  macron.isUntargetable = false;
  macron.macronUntargetableUntil = 0;
  macron.ignoreUnitCollisions = false;
  macron.ignoreObstaclesDuringDash = false;
  if (!target || target.hp <= 0) { macron.macronArenaActionId = null; return; }
  const center = { x: target.x, y: target.y };
  game.board.macronArena = { macronId: macron.id, targetId: target.id, center, radius: data.arenaRadius, remainingTurns: data.arenaDurationTurns };
  game.board.boundaryZones ||= [];
  const arena = { id: `${abilityId}:${macron.id}`, shape: 'hex', x: center.x, y: center.y, radius: data.arenaRadius, active: true, participantIds: [macron.id, target.id], damageMultiplier: data.outsideDamageMultiplier, healingMultiplier: data.outsideDamageMultiplier, outsideTargetPriorityMultiplier: data.outsideTargetPriorityMultiplier, visual: { sprite: 'macron-republican-arena.png', fill: '#d7bcff16', stroke: '#d8b8ff' } };
  game.board.boundaryZones.push(arena);
  for (const unit of game.board.troops) {
    if (unit === macron || unit === target || unit.hp <= 0 || unit.burrowed) continue;
    pushUnitToArenaEdge(game, unit, center, data.arenaRadius, macron.facing + Math.PI);
  }
  macron.macronArenaActionId = null;
  macron.macronArenaTarget = null;
}

export function onFrameUpdate(_game, macron) {
  if (macron.macronArenaActionId === abilityId && macron.macronUntargetableUntil && Date.now() >= macron.macronUntargetableUntil)
    macron.isUntargetable = false;
}

export function onTurnStart(game, macron) {
  const arena = game.board.macronArena;
  if (!arena || arena.macronId !== macron.id) return;
  const target = game.board.troops.find((unit) => unit.id === arena.targetId && unit.hp > 0);
  if (target) macron.focus = target;
}

export function validateAbility(_game, macron, _data, target) {
  if (!target || target.stats?.isMinion || target.stats?.isSummon || target.stats?.isBuilding || target.stats?.isNeutralMonster)
    return { valid: false, message: 'Select an enemy hero.' };
  if (macron.game?.board?.macronArena) return { valid: false, message: 'A republican arena is already active.' };
  return { valid: true };
}

export function onTurnEnd(game) {
  const arena = game.board.macronArena;
  if (!arena) return;
  arena.remainingTurns -= 1;
  const macron = game.board.troops.find((unit) => unit.id === arena.macronId);
  const target = game.board.troops.find((unit) => unit.id === arena.targetId);
  if (arena.remainingTurns <= 0 || !macron || !target) {
    clearArena(game, arena);
  }
}

export function onHealthDamage(game, _observer, target) {
  const arena = game.board.macronArena;
  if (arena && target?.hp <= 0 && (target.id === arena.macronId || target.id === arena.targetId)) clearArena(game, arena);
}

export default { abilityId, castAbility, validateAbility, onDashComplete, onFrameUpdate, onTurnStart, onTurnEnd, onHealthDamage };
