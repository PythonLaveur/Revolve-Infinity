import data from '../../../stats/heroes/minato/abilities/minato_promesse_des_flots.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { Troop } from '../../../combat/units/troop.js';
import { AbilityCard } from '../../../resources/cards/ability_card.js';
import { ABILITY_ICON_URLS } from '../../../assets/heroes/ability_icons.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';
export const abilityId = data.id;

function owningMinato(game, unit, card) {
  return game.board.troops.find((troop) => troop.id === card?.minatoOwnerId && troop.stats.id === 'minato') ||
    (unit.stats.id === 'minato' ? unit : null);
}
export function validateAbility(game, unit, ability, _target, card, x, y) {
  if (ability.id !== abilityId) return;
  if (card?.minatoRecast) {
    if (unit.id !== card.minatoRecipientId || game.turns.turnNumber > card.minatoExpiresAt)
      return { valid: false, message: 'Cette réactivation doit partir du héros ayant reçu la lettre.' };
    if (Math.hypot(x - unit.x, y - unit.y) > data.duckAimDistanceForMaxSpeed)
      return { valid: false, message: 'Choisis une direction à portée du héros.' };
    return { valid: true };
  }
  if (Math.hypot(x - unit.x, y - unit.y) > data.letterRange)
    return { valid: false, message: 'La lettre est hors de portée.' };
  return { valid: true };
}
export function castAbility(game, unit, ability, context) {
  if (ability.id !== abilityId) return;
  const { card, x, y } = context;
  if (card?.minatoRecast) {
    const minato = owningMinato(game, unit, card);
    if (!minato || minato.hp <= 0) return { handled: true };
    const dx = x - unit.x, dy = y - unit.y;
    const aimDistance = Math.hypot(dx, dy) || 1;
    const speedFraction = Math.max(0, Math.min(1, aimDistance / data.duckAimDistanceForMaxSpeed));
    const speed = data.duckMinSpeed + (data.duckMaxSpeed - data.duckMinSpeed) * speedFraction;
    minato.minatoPromiseAbilityId = abilityId;
    const duck = new Troop({
      id: 'minato_promise_duck', name: 'Canard de promesse', isSummon: true, isMinion: true, minionSize: 'small',
      size: data.duckSize, hp: 100, force: 0, atk: 0, apt: 0, armor: 0, magicResist: 0,
      movement: 0, range: 0, sight: 0, attackTypes: [], attackStyle: 'none', attackCost: 0, initialAC: 0,
      mass: data.duckMass, movementType: 'ground', riverTraversal: true, aggro: 0,
    }, unit.team, unit.x + dx / aimDistance * 14, unit.y + dy / aimDistance * 14);
    duck.directTargetable = false; duck.minatoDuck = true;
    duck.minatoPromiseAbilityId = abilityId;
    duck.summonedBy = minato;
    duck.minatoDuckOwner = minato; duck.minatoDuckSpeed = speed;
    duck.minatoDuckVelocity = { x: dx / aimDistance * speed, y: dy / aimDistance * speed };
    game.board.addTroop(duck);
    game.board.minatoDucks ||= [];
    game.board.minatoDucks.push(duck);
    minato.minatoActiveDuck = duck;
    return { handled: true };
  }
  const aimAngle = Math.atan2(y - unit.y, x - unit.x);
  unit.minatoPromiseAbilityId = abilityId;
  game.board.projectiles.push({ abilityId, caster: unit, minatoLetter: true, x: unit.x, y: unit.y,
    vx: Math.cos(aimAngle) * data.letterSpeed, vy: Math.sin(aimAngle) * data.letterSpeed,
    remaining: data.letterRange, team: unit.team, minatoOwnerId: unit.id, elapsed: 0 });
  return { handled: true };
}
export function onProjectileFrame(game, _owner, projectile, dt) {
  if (!projectile.minatoLetter) return;
  const distance = data.letterSpeed * dt;
  const oldX = projectile.x, oldY = projectile.y;
  projectile.x += projectile.vx * dt; projectile.y += projectile.vy * dt;
  projectile.remaining -= distance;
  game.board.visualZones.push({ x: projectile.x, y: projectile.y, length: 22, width: 16,
    remainingSeconds: dt, visual: { type: 'sprite', spriteKey: data.letterSpriteKey, width: 22, height: 16, opacity: 1 } });
  const dx = projectile.x - oldX, dy = projectile.y - oldY, length2 = dx * dx + dy * dy || 1;
  const target = game.board.troops.filter((troop) => troop.team === projectile.team && troop.id !== projectile.minatoOwnerId &&
      troop.hp > 0 && game.players[troop.team]?.units.includes(troop) && !troop.stats?.squadSize &&
    !troop.stats?.isBuilding && !troop.stats?.isMinion &&
    !troop.stats?.isSummon && !troop.stats?.isNeutralMonster)
    .map((troop) => {
      const t = Math.max(0, Math.min(1, ((troop.x - oldX) * dx + (troop.y - oldY) * dy) / length2));
      return { troop, distance: Math.hypot(troop.x - oldX - t * dx, troop.y - oldY - t * dy) };
    }).filter(({ troop, distance: d }) => d <= collisionRadiusOf(troop) + 10)
    .sort((a, b) => a.distance - b.distance)[0]?.troop;
  if (target || projectile.remaining <= 0) {
    if (target) {
      const owner = game.board.troops.find((troop) => troop.id === projectile.minatoOwnerId);
      if (owner?.hp > 0) {
        target.addEffect({ id: `${abilityId}-letter-shield-${target.id}-${game.turns.turnNumber}`, type: 'shield',
          displayLabel: 'Promesse des flots', iconUrl: EFFECT_ICON_URLS.minatoPromiseShield,
          remainingAmount: owner.effectiveAttributes.apt * data.shieldAptRatio,
          remainingTurns: data.allyShieldTurns, sourceUnit: owner, sourceActionType: abilityId });
        const player = game.players[owner.team];
        const card = new AbilityCard({ id: abilityId, name: 'Réponse à la promesse', troop: 'minato', apCost: data.apCost, acCost: data.acCost });
        Object.assign(card, { allowAnyAlliedCaster: true, ownerTeam: owner.team,
          minatoRecast: true, minatoOwnerId: owner.id, minatoRecipientId: target.id,
          expiresWithUnitIds: [owner.id, target.id],
          minatoExpiresAt: game.turns.turnNumber + data.recastWindowTurns,
          expiresAtTurn: game.turns.turnNumber + data.recastWindowTurns, targetingOverride: 'direction',
          iconUrl: ABILITY_ICON_URLS[data.recastIconKey] });
        player.abilityHand.addTemporary(card);
      }
    }
    const index = game.board.projectiles.indexOf(projectile); if (index >= 0) game.board.projectiles.splice(index, 1);
    return true;
  }
  return true;
}
export function planTurnMovement(game, minato, deadline) {
  const duck = minato.minatoActiveDuck;
  if (!duck || duck.hp <= 0 || minato.stunned) return;
  if (Math.hypot(duck.x - minato.x, duck.y - minato.y) <= data.retrievalRange) {
    minato.minatoRetrievingDuck = duck;
    minato.minatoPromiseAbilityId = abilityId;
    return { handled: true, waypoints: [{ x: duck.x, y: duck.y }] };
  }
  const original = minato.movementRemaining;
  minato.movementRemaining = minato.stats.movement * data.duckPursuitMovementFraction / Math.max(0.01, minato.movementSpeedMultiplier);
  const waypoints = game.moveAutomatically(minato, duck, false, [], deadline, { ignoreTargetEligibility: true, ignoreVisibleEnemies: true });
  minato.movementRemaining = original;
  return { handled: true, waypoints };
}
export function onTurnStart(game, unit) {
  if (unit.stats?.id === 'minato') {
    for (const player of game.players) player.abilityHand.cards = player.abilityHand.cards.filter((card) =>
      !(card.minatoOwnerId === unit.id && game.turns.turnNumber > card.minatoExpiresAt));
    return;
  }
  if (!unit.minatoDuck || unit.hp <= 0) return;
  const speed = unit.minatoDuckSpeed;
  let dx = unit.minatoDuckVelocity.x, dy = unit.minatoDuckVelocity.y;
  const length = Math.hypot(dx, dy) || 1;
  dx = dx / length * speed; dy = dy / length * speed;
  const start = { x: unit.x, y: unit.y };
  const end = { x: start.x + dx, y: start.y + dy };
  const hit = !game.canMoveSegment(unit, end, unit);
  if (!hit) { unit.x = end.x; unit.y = end.y; }
  else {
    const reversed = { x: -dx, y: -dy };
    const bounced = { x: start.x + reversed.x, y: start.y + reversed.y };
    if (game.canMoveSegment(unit, bounced, unit)) { unit.x = bounced.x; unit.y = bounced.y; }
    else unit.minatoDuckVelocity = { x: -unit.minatoDuckVelocity.x, y: -unit.minatoDuckVelocity.y };
    unit.minatoDuckVelocity = { x: -unit.minatoDuckVelocity.x, y: -unit.minatoDuckVelocity.y };
  }
  unit.minatoDuckSpeed *= data.duckSpeedDecayMultiplier;
}
export function onPostMovementFrame(game, minato) {
  const duck = minato.minatoRetrievingDuck;
  if (!duck || minato.isMoving()) return;
  const owner = minato;
  const enemyTargets = [...game.board.troops, ...game.board.turrets, ...game.board.towers].filter((target) => target.hp > 0 && target.team !== minato.team &&
    Math.hypot(target.x - duck.x, target.y - duck.y) <= data.splashRadius + collisionRadiusOf(target));
  for (const target of enemyTargets) {
    game.damageWithAbility({ ...data, id: abilityId, actionInstanceId: `${abilityId}:splash:${game.turns.turnNumber}`,
      damageType: 'physical', scaling: data.splashDamageScaling, targeting: 'area' }, owner, target);
    game.knockbackTarget(duck, target, data.splashKnockbackDistance);
  }
  minato.addEffect({ id: `${abilityId}-retrieval-${minato.id}-${game.turns.turnNumber}`, type: 'shield',
    displayLabel: 'Promesse tenue', iconUrl: EFFECT_ICON_URLS.minatoPromiseShield,
    remainingAmount: minato.effectiveAttributes.apt * data.shieldAptRatio,
    remainingTurns: data.selfShieldTurns, sourceUnit: minato, sourceActionType: abilityId });
  minato.addEffect({ id: `${abilityId}-force-${minato.id}-${game.turns.turnNumber}`, type: 'force-bonus',
    statModifiers: { force: 1 + data.forceBonusFraction },
    remainingTurns: data.forceBonusTurns, sourceUnit: minato, sourceActionType: abilityId });
  game.board.troops = game.board.troops.filter((troop) => troop !== duck);
  game.board.minatoDucks = (game.board.minatoDucks || []).filter((item) => item !== duck);
  minato.minatoActiveDuck = null; minato.minatoRetrievingDuck = null;
}
export default { abilityId, validateAbility, castAbility, onProjectileFrame, onTurnStart, onPostMovementFrame, planTurnMovement };
