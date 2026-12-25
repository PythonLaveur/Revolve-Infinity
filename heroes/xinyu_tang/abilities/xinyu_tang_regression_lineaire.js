import data from '../../../stats/heroes/xinyu_tang/abilities/xinyu_tang_regression_lineaire.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

function lineForUnit(unit) {
  return unit.effects?.find((effect) => effect.type === 'xinyu-line-lock' && effect.lineDirection);
}

function project(line, point) {
  const origin = line.lineOrigin || line.origin;
  const direction = line.lineDirection || line.direction;
  const t = (point.x - origin.x) * direction.x + (point.y - origin.y) * direction.y;
  return { x: origin.x + direction.x * t, y: origin.y + direction.y * t, t };
}

function distanceFromLine(line, point) {
  const origin = line.lineOrigin || line.origin;
  const direction = line.lineDirection || line.direction;
  return Math.abs((point.x - origin.x) * direction.y - (point.y - origin.y) * direction.x);
}

function clipLine(game, origin, direction) {
  const points = [];
  const add = (x, y) => {
    if (x < -1e-6 || x > game.board.width + 1e-6 || y < -1e-6 || y > game.board.height + 1e-6) return;
    if (!points.some((point) => Math.hypot(point.x - x, point.y - y) < 1e-4)) points.push({ x, y });
  };
  if (Math.abs(direction.x) > 1e-8) {
    for (const x of [0, game.board.width]) {
      const t = (x - origin.x) / direction.x;
      add(x, origin.y + t * direction.y);
    }
  }
  if (Math.abs(direction.y) > 1e-8) {
    for (const y of [0, game.board.height]) {
      const t = (y - origin.y) / direction.y;
      add(origin.x + t * direction.x, y);
    }
  }
  if (points.length < 2) return null;
  points.sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y));
  return { start: points[0], end: points.at(-1) };
}

function createVisual(game, origin, direction, caster, delayed) {
  const endpoints = clipLine(game, origin, direction);
  if (!endpoints) return null;
  return {
    abilityId, caster, team: caster.team, ...endpoints,
    visual: {
      type: 'xinyu-regression-line', dashed: delayed,
      stroke: delayed ? '#a9a9ff' : '#89baff', glow: '#5d75ff',
      opacity: delayed ? 0.62 : 0.96, lineWidth: data.lineWidth, glowBlur: 14,
    },
  };
}

export function getCastCosts(_game, xinyu) {
  return xinyu.pendingRegressionLine ? null : { apCost: 0, acCost: 0 };
}

export function validateAbility(_game, xinyu, ability, _target, _card, x, y) {
  if (ability.id !== abilityId) return null;
  if (Math.hypot(x - xinyu.x, y - xinyu.y) > data.castRange)
    return { valid: false, message: `Choisis un point à moins de ${data.castRange} unités.` };
  if (xinyu.pendingRegressionLine && Math.hypot(x - xinyu.pendingRegressionLine.x, y - xinyu.pendingRegressionLine.y) < 1)
    return { valid: false, message: 'Les deux points doivent définir une direction.' };
  return { valid: true };
}

function applyLineLock(game, xinyu, line, target) {
  if (target.hp <= 0 || target.team === xinyu.team || target.stats?.isBuilding) return;
  if (distanceFromLine(line, target) > data.lineWidth / 2 + collisionRadiusOf(target)) return;
  const position = project(line, target);
  if (game.canMoveSegment(target, position, target)) {
    target.x = position.x;
    target.y = position.y;
  }
  target.addEffect({
    id: `${abilityId}-lock-${xinyu.id}-${line.actionId}-${target.id}`,
    type: 'xinyu-line-lock', category: 'debuff',
    displayLabel: 'Verrouillé sur la régression',
    description: 'Le déplacement est limité à la droite; poussées et repoussements n’agissent que dans sa direction.',
    lineOrigin: { ...line.origin }, lineDirection: { ...line.direction }, movementConstraint: true,
    purgeable: false, iconUrl: EFFECT_ICON_URLS[data.effectIconKey],
    sourceUnit: xinyu, sourceActionType: abilityId,
  });
}

function activateLine(game, xinyu, line) {
  line.active = true;
  line.turnsLeft = data.duration;
  line.materializedAtTurn = game.turns.turnNumber;
  line.expiresAtTurnNumber = line.materializedAtTurn + data.duration;
  line.visual.dashed = false;
  line.visual.opacity = 1;
  line.visual.lineWidth = Math.max(line.visual.lineWidth, data.lineWidth);
  line.visual.glowBlur = 20;
  line.visual.spriteKey = 'xinyuRegressionLine';
  line.visual.tileLengthUnits = data.lineAssetTileLengthUnits;
  line.visual.tileOverlapUnits = data.lineWidth;
  for (const target of game.board.troops) applyLineLock(game, xinyu, line, target);
}

export function castAbility(game, xinyu, ability, context) {
  if (ability.id !== abilityId) return null;
  if (!xinyu.pendingRegressionLine) {
    xinyu.pendingRegressionLine = { x: context.x, y: context.y };
    return { handled: true, keepCard: true, continueTargeting: true,
      previewData: { start: xinyu.pendingRegressionLine, line: 'infinite' },
      message: 'Choisis le second point qui définit la droite.' };
  }
  const origin = { ...xinyu.pendingRegressionLine };
  const dx = context.x - origin.x;
  const dy = context.y - origin.y;
  const length = Math.hypot(dx, dy);
  xinyu.pendingRegressionLine = null;
  if (length < 1) return { handled: true };
  const direction = { x: dx / length, y: dy / length };
  const visual = createVisual(game, origin, direction, xinyu, true);
  if (!visual) return { handled: true };
  const line = { ...visual, origin, direction, actionId: context.actionId,
    active: false, delayRemaining: data.delayTurns };
  xinyu.regressionLines ||= [];
  xinyu.regressionLines.push(line);
  game.board.visualZones.push(line);
  return { handled: true };
}

function chooseLineTarget(game, unit) {
  const enemies = game.targetsFor(unit);
  unit.validateFocus(enemies);
  if (unit.focus && unit.canTarget(unit.focus)) return unit.focus;
  const visible = unit.selectTarget(enemies, { maxRange: unit.sightRange });
  if (visible) return visible;
  return [...game.board.turrets, ...game.board.towers]
    .filter((target) => target.hp > 0 && target.team !== unit.team)
    .sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b))[0] || null;
}

export function planTurnMovement(game, unit) {
  const lock = lineForUnit(unit);
  if (!lock) return;
  const start = project(lock, unit);
  const target = chooseLineTarget(game, unit);
  if (!target || unit.stunned) return { handled: true, waypoints: [] };
  const targetPoint = project(lock, target);
  const perpendicular = distanceFromLine(lock, target);
  const attackReach = unit.attackRangeAgainst(target) + collisionRadiusOf(unit) + collisionRadiusOf(target);
  const reachAlongLine = Math.sqrt(Math.max(0, attackReach ** 2 - perpendicular ** 2));
  const delta = targetPoint.t - start.t;
  if (perpendicular <= attackReach && Math.abs(delta) <= reachAlongLine) {
    unit.focus = target;
    return { handled: true, waypoints: [] };
  }
  const desiredT = perpendicular <= attackReach
    ? targetPoint.t - Math.sign(delta || 1) * reachAlongLine
    : targetPoint.t;
  const requestedDistance = Math.abs(desiredT - start.t);
  const availableDistance = Math.max(0, unit.movementRemaining * unit.movementSpeedMultiplier);
  const travel = Math.min(requestedDistance, availableDistance);
  const end = {
    x: start.x + lock.lineDirection.x * Math.sign(delta) * travel,
    y: start.y + lock.lineDirection.y * Math.sign(delta) * travel,
  };
  let ratio = 1;
  if (!game.isPathSegmentClear(start, end, unit, [])) {
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 16; iteration++) {
      const middle = (low + high) / 2;
      const candidate = { x: start.x + (end.x - start.x) * middle, y: start.y + (end.y - start.y) * middle };
      if (game.isPathSegmentClear(start, candidate, unit, [])) low = middle;
      else high = middle;
    }
    ratio = low;
    if (ratio < 0.01) return { handled: true, waypoints: [] };
  }
  const destination = { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio };
  const cost = game.movementCostForSegment(unit, start, destination);
  unit.movementRemaining = Math.max(0, unit.movementRemaining - cost / Math.max(0.01, unit.movementSpeedMultiplier));
  unit.focus = target;
  return { handled: true, waypoints: [destination] };
}

export function constrainForcedDisplacement(_game, unit, from, to) {
  const lock = lineForUnit(unit);
  if (!lock) return;
  const start = project(lock, from);
  const end = project(lock, to);
  return { handled: true, x: end.x, y: end.y, startX: start.x, startY: start.y };
}

export function onPostMovementFrame(game, xinyu) {
  if (!xinyu.regressionLines?.length) return;
  for (const line of xinyu.regressionLines) {
    if (line.active) {
      for (const target of game.board.troops) applyLineLock(game, xinyu, line, target);
      continue;
    }
    const updated = createVisual(game, line.origin, line.direction, xinyu, true);
    if (updated) Object.assign(line, updated);
  }
}

export function onTurnEnd(game, xinyu) {
  if (!xinyu.regressionLines?.length) return;
  for (const line of xinyu.regressionLines) {
    if (!line.active) {
      line.delayRemaining -= 1;
      if (line.delayRemaining <= 0) activateLine(game, xinyu, line);
    } else {
      line.turnsLeft = Math.max(0, line.expiresAtTurnNumber - game.turns.turnNumber);
      line.visual.remainingTurns = line.turnsLeft;
    }
  }
  const expired = new Set(xinyu.regressionLines.filter((line) => line.active && line.turnsLeft <= 0));
  if (expired.size) {
    for (const unit of game.board.troops) unit.effects = unit.effects.filter((effect) =>
      !(effect.type === 'xinyu-line-lock' && effect.sourceUnit === xinyu && effect.sourceActionType === abilityId &&
        [...expired].some((line) => effect.id.includes(`-${line.actionId}-`))));
  }
  xinyu.regressionLines = xinyu.regressionLines.filter((line) => !expired.has(line));
  game.board.visualZones = game.board.visualZones.filter((zone) => !expired.has(zone));
}

export function cancelAbilityTargeting(_game, xinyu) { xinyu.pendingRegressionLine = null; }

export default { abilityId, getCastCosts, validateAbility, castAbility, planTurnMovement,
  constrainForcedDisplacement, onPostMovementFrame, onTurnEnd, cancelAbilityTargeting };
