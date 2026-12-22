import chargeData from '../../../stats/heroes/alice/abilities/alice_charge.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { scaleDamage } from '../../../combat/units/damage.js';
import { EffectSystem } from '../../../combat/effects/system.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { GAME_PARAMS } from '../../../stats/constants/index.js';

export const abilityId = chargeData.id;

function updateChargeDisplay(alice) {
  const effect = alice.effects.find((active) => active.id === `${abilityId}-active-${alice.id}`);
  if (!effect || !alice.charging) return;
  const chargeFraction = Math.min(1, alice.charging.turns / chargeData.doubleDamageAfterTurns);
  effect.momentumCurrent = alice.momentumMagnitude;
  effect.momentumMaximum = alice.momentumMaximum;
  effect.chargeTurns = alice.charging.turns;
  effect.chargeTurnsForFullImpact = chargeData.doubleDamageAfterTurns;
  effect.impactDamage = Math.round(scaleDamage(alice.effectiveScalingStats, chargeData.scaling) * chargeFraction);
}

function visibleEnemies(game, alice) {
  return game.targetsFor(alice).filter((target) => target.team !== alice.team && target.hp > 0 && alice.canTarget(target));
}

export function stopCharge(game, alice, consumeMomentum = false) {
  const needsLandingResolution = alice.hoovering || alice.airborne;
  alice.charging = null;
  EffectSystem.remove(alice, (effect) => effect.id === `${abilityId}-active-${alice.id}`);
  if (Number.isFinite(alice.chargingMomentumDecayRate)) {
    alice.momentumDecayRate = alice.chargingMomentumDecayRate;
    alice.chargingMomentumDecayRate = null;
  }
  alice.knockbackImmune = false;
  alice.hoovering = false;
  alice.airborne = false;
  if (consumeMomentum) alice.clearMomentum();
  if (needsLandingResolution) {
    const landing = game.findNearestTerrainPosition(alice);
    if (landing) {
      alice.x = landing.x;
      alice.y = landing.y;
      game.resolveDeploymentPushes([alice], { timeLimitMs: GAME_PARAMS.deployment.manualPushBudgetMs });
    }
  }
}

export function validateAbility(game, alice) {
  return visibleEnemies(game, alice).length
    ? { valid: true }
    : { valid: false, message: 'Alice doit voir un ennemi pour charger.' };
}

export function castAbility(_game, alice, _data, context) {
  alice.charging = { abilityId, actionId: context.actionId, turns: 0 };
  alice.addEffect({
    id: `${abilityId}-active-${alice.id}`,
    type: 'momentum-charge',
    category: 'buff',
    displayLabel: 'Charge de l’aurore',
    iconUrl: ABILITY_ICON_URLS[abilityId],
    activeUntilRemoved: true,
    momentumConversionRateBonus: chargeData.momentumConversionRateBonus,
    knockbackImmune: true,
    sourceUnit: alice,
    sourceActionType: abilityId,
  });
  updateChargeDisplay(alice);
  alice.chargingMomentumDecayRate = alice.momentumDecayRate;
  alice.momentumDecayRate = chargeData.momentumDecayRate;
  alice.knockbackImmune = true;
  return { handled: true };
}

function nearestHitOnSegment(alice, start, end, enemies) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  return enemies.map((target) => {
    const projection = lengthSquared > 0
      ? Math.max(0, Math.min(1, ((target.x - start.x) * dx + (target.y - start.y) * dy) / lengthSquared))
      : 0;
    const distance = Math.hypot(target.x - (start.x + dx * projection), target.y - (start.y + dy * projection));
    return { target, projection, distance };
  }).filter(({ target, distance }) => distance <= alice.collisionRadius + collisionRadiusOf(target))
    .sort((a, b) => a.projection - b.projection)[0] || null;
}

export function onFrameUpdate(game, alice) {
  if (!alice.charging) return;
  if (!visibleEnemies(game, alice).length || alice.effects.some((effect) =>
    ['stun', 'root', 'airborne', 'knock-up', 'knockup'].includes(effect.type))) {
    stopCharge(game, alice);
    return;
  }
  alice.hoovering = alice.charging.turns >= chargeData.hooveringAfterTurns;
  alice.airborne = alice.charging.turns >= chargeData.airborneAfterTurns;
  updateChargeDisplay(alice);
}

export function onTurnEnd(game, alice) {
  if (!alice.charging || game.turns.currentTeam !== alice.team) return;
  alice.charging.turns += 1;
  alice.hoovering = alice.charging.turns >= chargeData.hooveringAfterTurns;
  alice.airborne = alice.charging.turns >= chargeData.airborneAfterTurns;
  updateChargeDisplay(alice);
}

export function onPostMovementFrame(game, alice, movementStartPositions) {
  if (!alice.charging || alice.hp <= 0) return;
  const start = movementStartPositions.get(alice);
  if (!start) return;
  const end = { x: alice.x, y: alice.y };
  const hit = nearestHitOnSegment(alice, start, end, visibleEnemies(game, alice));
  if (!hit) return;
  const chargedDamageFraction = Math.min(1, alice.charging.turns / chargeData.doubleDamageAfterTurns);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  const direction = length === 1 && dx === 0 && dy === 0
    ? { x: Math.cos(alice.facing || 0), y: Math.sin(alice.facing || 0) }
    : { x: dx / length, y: dy / length };
  alice.facing = Math.atan2(direction.y, direction.x);
  const damageData = {
    ...chargeData,
    actionInstanceId: alice.charging.actionId || `${abilityId}:charge:${game.turns.turnNumber}`,
    damage: Math.round(scaleDamage(alice.effectiveScalingStats, chargeData.scaling) * chargedDamageFraction),
  };
  const momentumFraction = alice.momentumMaximum > 0
    ? Math.min(1, alice.momentumMagnitude / alice.momentumMaximum)
    : 0;
  game.startBasicAttackAnimation(alice, hit.target, {
    damageType: 'physical',
    animationIntensity: 1 + momentumFraction * chargeData.momentumImpactIntensityBonus,
  });
  const origin = { x: hit.target.x - direction.x, y: hit.target.y - direction.y };
  game.knockbackTarget(origin, hit.target,
    (alice.effectiveScalingStats.force || alice.stats.force) * chargeData.dragDistanceForceMultiplier);
  game.damageWithAbility(damageData, alice, hit.target, { ranged: false });
  if (hit.target.hp > 0)
    hit.target.addEffect({
      id: `${abilityId}-stun-${alice.id}`, type: 'stun', remainingTurns: chargeData.stunDuration,
      sourceUnit: alice, sourceActionId: damageData.actionInstanceId, sourceActionType: abilityId,
    });
  game.addEvent(`${alice.stats.name} empale ${hit.target.stats?.name || 'a target'} avec Charge de l’aurore.`, alice.team);
  stopCharge(game, alice, true);
}

export function onHostileEffectApplied(_game, alice, target, effect) {
  if (target === alice && alice.charging && ['stun', 'root', 'airborne', 'knock-up', 'knockup'].includes(effect.type))
    stopCharge(_game, alice);
}

export default { abilityId, validateAbility, castAbility, onFrameUpdate, onTurnEnd, onPostMovementFrame, onHostileEffectApplied };
