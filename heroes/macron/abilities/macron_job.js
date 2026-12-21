import { scaleDamage, applyResistance } from '../../../combat/units/damage.js';
import { Troop } from '../../../combat/units/troop.js';
import { RADIUS_PER_SIZE } from '../../../combat/units/stats.js';

export const abilityId = 'macron_job';

export function validateAbility(game, macron, data, target) {
  if (!target || target.stats?.isMinion || target.stats?.isSummon || target.stats?.isBuilding || target.stats?.isNeutralMonster)
    return { valid: false, message: 'Select an enemy hero.' };
  if (!game.board.macronCrosswalks?.some((crossing) => crossing.ownerId === macron.id && crossing.expiresAt > game.turns.turnNumber))
    return { valid: false, message: 'Je trouve un boulot requires an active pedestrian crossing.' };
  return { valid: true };
}

export function castAbility(game, macron, data, context) {
  if (data.id !== abilityId) return;
  macron.macronJobAbilityId = abilityId;
  macron.macronJobTarget = context.target;
  macron.waypoints = [{ x: context.target.x, y: context.target.y }];
  macron.dashingTo = context.target;
  macron.ignoreUnitCollisions = true;
  macron.ignoreObstaclesDuringDash = true;
  macron.resolveUnitCollisionsOnStop = true;
  return { handled: true };
}

function acBuff(game, unit, data, source) {
  const sourceId = source?.id || source;
  unit.addEffect({ id: `macron-job-ac-${sourceId}`, type: 'ac-generation', modifierKey: `macron-job-${sourceId}`, multiplier: data.acGenerationMultiplier, remainingTurns: data.duration, sourceUnit: source, displayLabel: 'A new job' });
}

function hitJobTarget(game, macron, data, target) {
  if (!target || target.hp <= 0) return;
  const raw = scaleDamage(macron.effectiveScalingStats, data.scaling);
  const damage = Math.round(applyResistance(raw, target.armor ?? target.stats?.armor ?? 0, 'physical', macron.flatArmorPen, macron.armorPenPercent) * (target.isArenaStructure ? data.structureDamageMultiplier : 1));
  game.board.attackAnimations.push({ kind: 'melee', style: 'dash-strike', attacker: macron, target, from: { x: macron.x, y: macron.y }, damageType: 'physical', elapsed: 0, duration: data.hitAnimationDurationSeconds });
  game.applyDamage(target, damage, macron, { damageType: 'physical', sourceActionType: abilityId });
  acBuff(game, macron, data, macron);
  const briefcaseStats = {
    id: `${abilityId}-briefcase`,
    name: 'Macron’s briefcase',
    isMacronBriefcase: true,
    attackStyle: 'none',
    hp: 1,
    initialAC: 0,
    movement: 0,
    movementType: 'ground',
    size: data.briefcaseCollisionRadius / RADIUS_PER_SIZE,
    mass: data.briefcaseMass,
    force: 0,
    range: 0,
    sight: 0,
    attackTypes: [],
    targetNeutralMonsters: false,
    momentumConversionRate: 0,
    momentumMaximum: 0,
  };
  const briefcase = new Troop(briefcaseStats, macron.team, macron.x, macron.y);
  briefcase.isMacronBriefcase = true;
  briefcase.isUntargetable = true;
  const behind = (macron.facing || 0) + Math.PI;
  const centerDistance = macron.collisionRadius + briefcase.collisionRadius + data.briefcaseEdgeGap;
  const spawn = {
    x: Math.max(briefcase.collisionRadius, Math.min(game.board.width - briefcase.collisionRadius, macron.x + Math.cos(behind) * centerDistance)),
    y: Math.max(briefcase.collisionRadius, Math.min(game.board.height - briefcase.collisionRadius, macron.y + Math.sin(behind) * centerDistance)),
  };
  const legalSpawn = game.findNearestTerrainPosition(briefcase, spawn) || spawn;
  briefcase.x = legalSpawn.x;
  briefcase.y = legalSpawn.y;
  game.addTroop(briefcase, { registerWithPlayer: false });
  game.board.macronJobs ||= [];
  game.board.macronJobs.push({ unit: briefcase, x: briefcase.x, y: briefcase.y, crossingOwnerId: macron.id, expiresAt: game.turns.turnNumber + data.duration, claimedBy: null });
}

function pointSegmentDistance(point, start, end) {
  const dx = end.x - start.x; const dy = end.y - start.y;
  const denom = dx * dx + dy * dy;
  const t = denom ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / denom)) : 0;
  return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
}

export function onJobClicked(game, macron, unit, job) {
  if (!unit || !job || unit.id === macron.id || unit.team !== macron.team || unit.hp <= 0 || !game.stats[unit.stats?.id] || unit.stats.isBuilding || unit.isMoving() || job.claimedBy)
    return false;
  const crossing = game.board.macronCrosswalks?.find((item) => item.ownerId === macron.id && item.expiresAt > game.turns.turnNumber);
  if (!crossing || pointSegmentDistance(unit, crossing.start, crossing.end) > crossing.width / 2 + unit.collisionRadius)
    return false;
  const pickupRadius = game.abilities[abilityId].jobPickupRadius;
  if (Math.hypot(unit.x - job.x, unit.y - job.y) <= pickupRadius) {
    acBuff(game, unit, game.abilities[abilityId], macron);
    job.expiresAt = 0;
    return true;
  }
  job.claimedBy = unit.id;
  unit.waypoints = [{ x: job.x, y: job.y }];
  unit.dashingTo = { x: job.x, y: job.y };
  unit.ignoreUnitCollisions = true;
  unit.ignoreObstaclesDuringDash = true;
  unit.resolveUnitCollisionsOnStop = true;
  unit.macronJobPickupId = macron.id;
  return true;
}

export function onDashComplete(game, macron) {
  if (macron.macronJobAbilityId !== abilityId) return;
  const data = game.abilities[abilityId];
  hitJobTarget(game, macron, data, macron.macronJobTarget);
  macron.macronJobAbilityId = null;
  macron.macronJobTarget = null;
  macron.ignoreUnitCollisions = false;
  macron.ignoreObstaclesDuringDash = false;
}

export function onPostMovementFrame(game) {
  const jobs = game.board.macronJobs || [];
  const activeJobs = [];
  for (const job of jobs) {
    if (job.expiresAt <= game.turns.turnNumber || !job.unit || job.unit.hp <= 0) {
      if (job.unit) game.board.troops = game.board.troops.filter((unit) => unit !== job.unit);
      continue;
    }
    job.x = job.unit.x;
    job.y = job.unit.y;
    const claimant = game.board.troops.find((unit) => unit.id === job.claimedBy);
    if (job.claimedBy && !claimant) job.claimedBy = null;
    if (claimant && !claimant.isMoving() && Math.hypot(claimant.x - job.x, claimant.y - job.y) <= game.abilities[abilityId].jobPickupRadius) {
      const data = game.abilities[abilityId];
      const owner = game.board.troops.find((unit) => unit.id === job.crossingOwnerId) || job.crossingOwnerId;
      acBuff(game, claimant, data, owner);
      claimant.ignoreUnitCollisions = false;
      claimant.ignoreObstaclesDuringDash = false;
      claimant.resolveUnitCollisionsOnStop = false;
      claimant.dashingTo = null;
      claimant.macronJobPickupId = null;
      job.expiresAt = 0;
    } else if (claimant && !claimant.isMoving()) {
      claimant.macronJobPickupId = null;
      job.claimedBy = null;
    }
    activeJobs.push(job);
  }
  game.board.macronJobs = activeJobs;
}

export default { abilityId, validateAbility, castAbility, onDashComplete, onPostMovementFrame, onJobClicked };
