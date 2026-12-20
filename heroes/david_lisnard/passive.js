import { HERO_STATS } from '../../stats/heroes/david_lisnard/index.js';
import { CONTROL_EFFECT_TYPES, MOVEMENT_CONTROL_EFFECT_TYPES } from '../../combat/effects/catalog.js';
import { effectWeightOf } from '../../combat/units/effect_weight.js';

export { HERO_STATS };
export const heroId = 'david_lisnard';
const ABILITY_IDS = {
  dash: 'david_lisnard_court_circuit_administratif',
  mark: 'david_lisnard_voici_le_coupable',
  transformation: 'david_lisnard_il_se_passe_quelque_chose',
};

function transformationEffect(david) {
  return david.effects.find((effect) => effect.id === `${ABILITY_IDS.transformation}-${david.id}`);
}

function grantEnergy(game, david, baseAmount, source = null) {
  const transformation = transformationEffect(david);
  const multiplier = transformation?.energyGainMultiplier || 1;
  const amount = game.gainEnergy(david, baseAmount * multiplier, source);
  if (transformation && transformation.preparationTurnsRemaining > 0)
    transformation.preparationEnergyGained = (transformation.preparationEnergyGained || 0) + amount;
  return amount;
}

function grantSourceEnergy(game, david, source, sourceActionType, actionInstanceId, eventType, amount, target = david) {
  if (!source || source.team === david.team || amount <= 0) return 0;
  const turn = Number(game.turns?.turnNumber) || 0;
  const sourceKey = `${source.id || source.stats?.id || source.name || 'unknown'}:${sourceActionType || 'untyped'}`;
  david.davidSourceEvents ||= Object.create(null);
  let record = david.davidSourceEvents[sourceKey];
  if (!record || record.activeTurn !== turn) {
    const unfamiliar = !record || turn - record.lastSeenTurn >= HERO_STATS.passive.recentSourceWindowTurns;
    record = {
      ...(record || {}),
      activeTurn: turn,
      lastSeenTurn: turn,
      multiplier: unfamiliar ? HERO_STATS.passive.unfamiliarSourceMultiplier : 1,
      eventTurns: Object.create(null),
    };
    david.davidSourceEvents[sourceKey] = record;
  }
  const eventKey = `${actionInstanceId || sourceActionType || 'untyped'}:${eventType}:${target?.id || target?.stats?.id || 'self'}`;
  if (record.eventTurns[eventKey] === turn) return 0;
  record.eventTurns[eventKey] = turn;
  return grantEnergy(game, david, amount * record.multiplier * effectWeightOf(source), source);
}

function boardTargets(game, david) {
  const dragon = game.neutralDragonTargetFor(david.team);
  return [
    ...game.board.troops.filter((unit) => unit.team !== david.team && unit.hp > 0 && !unit.burrowed && !unit.isUntargetable),
    ...game.board.turrets.filter((unit) => unit.team !== david.team && unit.hp > 0),
    ...game.board.towers.filter((unit) => unit.team !== david.team && unit.hp > 0),
    ...(dragon ? [dragon] : []),
  ];
}

function empoweredEnergy(david, data, context = {}) {
  const minimum = data.empoweredEnergyThreshold || HERO_STATS.passive.empoweredThreshold;
  if (david.davidRecast?.abilityId === data.id) return 0;
  if (david.energy < minimum) return 0;
  const spent = david.energy;
  context.game?.consumeEnergy(david, spent, data.id);
  return spent;
}

function clearMarkedTargetControls(game, david, markedTarget) {
  for (const ally of game.board.troops) {
    if (ally.team !== david.team || ally.hp <= 0) continue;
    const before = ally.effects.length;
    ally.effects = ally.effects.filter((effect) =>
      !(effect.sourceUnit === markedTarget && CONTROL_EFFECT_TYPES.includes(effect.type)),
    );
    if (ally.effects.length === before) continue;
    ally.stunned = ally.effects.some((effect) => MOVEMENT_CONTROL_EFFECT_TYPES.includes(effect.type));
  }
}

function cleanseAtThreshold(game, david, markedTarget, mark) {
  if (!Number.isFinite(mark.cleanseThreshold) || mark.cleanseTriggered || markedTarget.hp / Math.max(1, markedTarget.maxHp) > mark.cleanseThreshold)
    return;
  mark.cleanseTriggered = true;
  clearMarkedTargetControls(game, david, markedTarget);
  game.addEvent(`${david.stats.name}'s mark freed allies from ${markedTarget.stats?.name || 'the marked target'}'s controls.`, david.team);
}

function dashTargets(game, david, start, end, width) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 0) return [];
  return boardTargets(game, david).filter((target) => {
    const projection = Math.max(0, Math.min(1, ((target.x - start.x) * dx + (target.y - start.y) * dy) / lengthSquared));
    const nearestX = start.x + projection * dx;
    const nearestY = start.y + projection * dy;
    return Math.hypot(target.x - nearestX, target.y - nearestY) <= width + (target.collisionRadius || target.radius || 0);
  });
}

function castDash(game, david, data, context) {
  const recast = david.davidRecast?.abilityId === data.id ? david.davidRecast : null;
  let spent = recast?.energySpent || 0;
  if (recast) david.davidRecast = null;
  else {
    spent = empoweredEnergy(david, data, { ...context, game });
    if (spent >= data.empoweredEnergyThreshold) {
      const recastCard = game.players[david.team].abilityHand.addTemporary({
        ...context.card,
        temporaryLabel: 'RECAST',
        temporaryId: `david-recast-${david.id}-${game.turns.turnNumber}`,
        expiresAtTurn: game.turns.turnNumber + 2,
      });
      david.davidRecast = {
        abilityId: data.id,
        energySpent: spent,
        startedAtTurn: game.turns.turnNumber,
        card: recastCard,
      };
    }
  }
  const range = data.dashDistance + (recast ? spent * data.recastRangePerEnergy : 0);
  const dx = context.x - david.x;
  const dy = context.y - david.y;
  const aimLength = Math.hypot(dx, dy) || 1;
  const distance = Math.min(range, aimLength);
  const start = { x: david.x, y: david.y };
  let end = { x: david.x + (dx / aimLength) * distance, y: david.y + (dy / aimLength) * distance };
  const destinationClear = (fraction) => game.isPathSegmentClear(
    start,
    { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction },
    david,
    game.board.troops,
  );
  if (!destinationClear(1)) {
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 16; iteration++) {
      const middle = (low + high) / 2;
      if (destinationClear(middle)) low = middle;
      else high = middle;
    }
    end = { x: start.x + (end.x - start.x) * low, y: start.y + (end.y - start.y) * low };
  }
  const scaledData = recast
    ? {
        ...data,
        scaling: Object.fromEntries(Object.entries(data.scaling || {}).map(([key, value]) => [
          key,
          value * (1 + spent * data.recastDamageMultiplierPerEnergy),
        ])),
      }
    : data;
  const hits = dashTargets(game, david, start, end, data.collisionRadius);
  if (hits.length) game.showDamageArea({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, radius: data.collisionRadius, team: david.team });
  for (const target of hits) game.damageWithAbility(scaledData, david, target);
  if (Math.hypot(end.x - start.x, end.y - start.y) > 1) {
    david.facing = Math.atan2(end.y - start.y, end.x - start.x);
    david.waypoints = [end];
    david.ignoreUnitCollisions = true;
    david.resolveUnitCollisionsOnStop = true;
  }
  return { handled: true };
}

function castMark(game, david, data, target, context) {
  const spent = empoweredEnergy(david, data, { ...context, game });
  target.addEffect({
    id: `${data.id}-silence-${david.id}`,
    type: 'silence',
    remainingTurns: data.silenceDuration,
    sourceUnit: david,
    sourceActionId: context.actionId || data.actionInstanceId || data.id,
    sourceActionType: data.id,
  });
  target.addEffect({
    id: `${data.id}-mark-${david.id}`,
    type: 'david-culpable-mark',
    displayLabel: 'Voici le coupable',
    category: 'debuff',
    isNegative: true,
    remainingTurns: data.markDuration,
    storedDamage: 0,
    storedDamageRatio: data.storedDamageRatio,
    cleanseThreshold: spent >= data.empoweredEnergyThreshold
      ? data.empoweredCleanseThresholdBase + spent * data.empoweredCleanseThresholdPerEnergy
      : null,
    sourceUnit: david,
    sourceActionId: context.actionId || data.actionInstanceId || data.id,
    sourceActionType: data.id,
  });
  const mark = target.effects.find((effect) => effect.id === `${data.id}-mark-${david.id}`);
  if (mark) cleanseAtThreshold(game, david, target, mark);
  return { handled: true };
}

function castTransformation(game, david, data) {
  if (transformationEffect(david)) return { handled: true };
  const spent = empoweredEnergy(david, data, { game });
  const selfDamage = david.maxHp * data.healthCostMaxHpRatio;
  game.applyDamage(david, selfDamage, david, {
    damageType: 'true',
    skipDamageMitigationHooks: true,
    skipDamageAmplifiers: true,
    actionId: data.id,
  });
  if (david.hp <= 0) return { handled: true };
  david.addEffect({
    id: `${data.id}-${david.id}`,
    type: 'david-transformation',
    category: 'buff',
    displayLabel: 'Il se passe quelque chose',
    remainingTurns: data.totalDuration,
    preparationTurnsRemaining: data.preparationDuration,
    preparationEnergyGained: 0,
    energyGainMultiplier: data.energyGainMultiplier,
    damageReduction: david.effectiveAttributes.force * data.incomingDamageReductionPerForce +
      spent * data.empoweredDamageReductionPerEnergySpent,
    empoweredEnergySpent: spent,
    sourceUnit: david,
    sourceActionId: data.actionInstanceId || data.id,
  });
  game.addEvent(`${david.stats.name} begins transforming.`, david.team);
  return { handled: true };
}

function beginTransformation(david, effect, data) {
  if (effect.transformed) return;
  const gained = effect.preparationEnergyGained || 0;
  const hpBonus = gained * data.transformedHealthPerEnergyGained +
    effect.empoweredEnergySpent * data.empoweredHealthPerEnergySpent;
  const forceBonus = gained * data.transformedForcePerEnergyGained +
    effect.empoweredEnergySpent * data.empoweredForcePerEnergySpent;
  effect.transformed = true;
  effect.originalSize = david.size;
  effect.originalMaxHp = david.maxHp;
  effect.originalForce = david.stats.force;
  effect.originalVisualIconId = david.visualIconId;
  david.size *= data.transformedSizeMultiplier;
  david.maxHp += hpBonus;
  david.hp = Math.min(david.maxHp, david.hp + hpBonus);
  david.stats.force += forceBonus;
  david.visualIconId = 'david_lisnard_transformed';
}

function endTransformation(david, effect) {
  if (effect.transformed) {
    david.size = effect.originalSize;
    david.maxHp = effect.originalMaxHp;
    david.hp = Math.min(david.hp, david.maxHp);
    david.stats.force = effect.originalForce;
    david.visualIconId = effect.originalVisualIconId || null;
  }
}

export function beforeBasicAttack(game, david) {
  const profile = david.stats.basicAttack;
  const threshold = profile.empoweredEnergyThreshold;
  david.davidEmpoweredBasicEnergy = david.energy >= threshold ? david.energy : 0;
  if (david.davidEmpoweredBasicEnergy > 0)
    game.consumeEnergy(david, david.davidEmpoweredBasicEnergy, 'basic-attack');
  return null;
}

export function onBasicAttack(game, david, _primaryTarget, _totalDamage, profile, hitTargets = []) {
  for (const target of hitTargets) {
    if (profile.energyPerTarget > 0)
      grantEnergy(game, david, profile.energyPerTarget * effectWeightOf(target), target);
    const spent = david.davidEmpoweredBasicEnergy || 0;
    if (!spent || !target || target.hp <= 0 || target.isNeutralDragonTarget) continue;
    const reduction = david.effectiveAttributes.force * profile.empoweredArmorReductionPerForce *
      (1 + spent / profile.empoweredArmorReductionEnergyDivisor);
    target.addEffect({
      id: `david-empowered-attack-armor-${david.id}`,
      type: 'defense',
      category: 'debuff',
      isNegative: true,
      displayLabel: 'Armor reduced by David',
      armor: -reduction,
      magicResist: 0,
      sourceUnit: david,
      sourceActionId: david.currentCombatActionId || 'basic-attack',
    });
  }
  david.davidEmpoweredBasicEnergy = 0;
}

export function onAbilityHit(game, david, data, target) {
  if (data.id === ABILITY_IDS.dash && data.energyPerTarget > 0)
    grantEnergy(game, david, data.energyPerTarget * (data.perTargetEffectWeight ? effectWeightOf(target) : 1), target);
}

export function onHealthDamage(game, david, damagedTarget, source, healthDamage, flags = {}) {
  if (source === david && damagedTarget !== david && healthDamage > 0) {
    for (const mark of damagedTarget.effects?.filter((effect) => effect.type === 'david-culpable-mark' && effect.sourceUnit === david) || []) {
      mark.storedDamage += healthDamage;
      cleanseAtThreshold(game, david, damagedTarget, mark);
    }
  }
  if (damagedTarget === david && healthDamage > 0) {
    const actionId = flags.actionId || 'untyped-damage';
    grantSourceEnergy(
      game,
      david,
      source,
      flags.sourceActionType || actionId.replace(/:\d+$/, ''),
      actionId,
      'damage',
      HERO_STATS.passive.energyPerDamageEvent,
    );
  }
}

export function onHostileEffectApplied(game, david, target, effect, source) {
  if (target !== david) return;
  grantSourceEnergy(
    game,
    david,
    source,
    effect.sourceActionType || effect.id,
    effect.sourceActionId || effect.id,
    'hostile-effect',
    HERO_STATS.passive.energyPerHostileEffect,
  );
}

export function modifyIncomingDamage(_game, david, target, amount) {
  if (target !== david) return null;
  const transformation = transformationEffect(david);
  if (!transformation || amount <= 0) return null;
  return { handled: true, target, amount: Math.max(0, amount - transformation.damageReduction), owner: david };
}

export function onTurnEnd(game, david) {
  const recast = david.davidRecast;
  if (recast && game.activePlayer().team === david.team && game.turns.turnNumber > recast.startedAtTurn) {
    david.davidRecast = null;
  }
  const effect = transformationEffect(david);
  if (!effect) return;
  if (effect.preparationTurnsRemaining > 0) {
    effect.preparationTurnsRemaining -= 1;
    if (effect.preparationTurnsRemaining === 0) {
      beginTransformation(david, effect, game.abilities[ABILITY_IDS.transformation]);
      game.addEvent(`${david.stats.name} transforms.`, david.team);
    }
  }
}

export function onEffectExpired(game, david, target, effect) {
  if (effect.type === 'david-culpable-mark') {
    const caster = effect.sourceUnit || david;
    if (target.hp <= 0 || !(effect.storedDamage > 0)) return;
    const raw = Math.round(effect.storedDamage * effect.storedDamageRatio);
    if (raw > 0) game.damageWithAbility({
      id: ABILITY_IDS.mark,
      name: 'Voici le coupable',
      targeting: 'unit',
      damage: raw,
      damageType: 'magic',
      structureDamageMultiplier: 0.5,
      scaling: {},
    }, caster, target, { actionId: ABILITY_IDS.mark });
    game.addEvent(`${caster.stats.name}'s mark detonated on ${target.stats?.name || 'the target'}.`, caster.team);
  }
  if (effect.type === 'david-transformation') endTransformation(david, effect);
}

export function validateAbility(_game, david, data) {
  if (data.id === ABILITY_IDS.transformation && transformationEffect(david))
    return { valid: false, message: 'David is already in this transformation.' };
  return { valid: true };
}

export function castAbility(game, david, data, context) {
  if (data.id === ABILITY_IDS.dash) return castDash(game, david, data, context);
  if (data.id === ABILITY_IDS.mark) return castMark(game, david, data, context.target, context);
  if (data.id === ABILITY_IDS.transformation) return castTransformation(game, david, data);
  return null;
}

export default function createHeroBehavior() {
  return {
    heroId,
    beforeBasicAttack,
    onBasicAttack,
    onAbilityHit,
    onHealthDamage,
    onHostileEffectApplied,
    modifyIncomingDamage,
    onTurnEnd,
    onEffectExpired,
    validateAbility,
    castAbility,
  };
}
