export const abilityId = 'trump_customs_border';

const cross = (a, b, point) =>
  (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);

export function attackCrossesBorder(attacker, target, border) {
  if (!attacker || !target || !border || attacker === target) return false;
  const firstSide = cross(border.start, border.end, attacker);
  const secondSide = cross(border.start, border.end, target);
  if (firstSide * secondSide >= 0) return false;
  const movement = { x: target.x - attacker.x, y: target.y - attacker.y };
  const boundary = { x: border.end.x - border.start.x, y: border.end.y - border.start.y };
  const denominator = movement.x * boundary.y - movement.y * boundary.x;
  if (Math.abs(denominator) < 1e-8) return false;
  const fromAttacker = { x: border.start.x - attacker.x, y: border.start.y - attacker.y };
  const attackProgress = (fromAttacker.x * boundary.y - fromAttacker.y * boundary.x) / denominator;
  const borderProgress = (fromAttacker.x * movement.y - fromAttacker.y * movement.x) / denominator;
  return attackProgress >= 0 && attackProgress <= 1 && borderProgress >= 0 && borderProgress <= 1;
}

export function validateAbility(_game, trump, data, _target, _card, x, y) {
  if (data.id !== abilityId) return;
  if (trump.customsBorder) return { valid: false, message: 'A Customs Border is already active' };
  if (Math.hypot(x - trump.x, y - trump.y) > data.castRange)
    return { valid: false, message: `Both border points must be within ${data.castRange} units of Trump` };
  if (trump.pendingCustomsBorderStart && Math.hypot(x - trump.pendingCustomsBorderStart.x, y - trump.pendingCustomsBorderStart.y) < 1)
    return { valid: false, message: 'Choose a second point away from the first' };
}

export function getCastCosts(_game, trump, data) {
  if (data.id !== abilityId) return;
  if (!trump.pendingCustomsBorderStart) return { apCost: 0, acCost: 0 };
}

export function cancelAbilityTargeting(_game, trump, id) {
  if (id === abilityId) trump.pendingCustomsBorderStart = null;
}

function clearBorder(game, trump, reason) {
  const border = trump.customsBorder;
  if (!border) return;
  game.board.visualZones = game.board.visualZones.filter((zone) => zone !== border);
  trump.customsBorder = null;
  game.addEvent(`Customs Border ended (${reason}).`, trump.team);
}

export function castAbility(game, trump, data, context) {
  if (data.id !== abilityId) return;
  if (!trump.pendingCustomsBorderStart) {
    trump.pendingCustomsBorderStart = { x: context.x, y: context.y };
    return {
      handled: true,
      keepCard: true,
      continueTargeting: true,
      previewData: { start: trump.pendingCustomsBorderStart },
      message: 'Choose the second border point',
    };
  }
  const border = {
    abilityId,
    team: trump.team,
    owner: trump,
    start: { ...trump.pendingCustomsBorderStart },
    end: { x: context.x, y: context.y },
    durationTurns: data.durationTurns,
    expiresAtTurn: game.turns.turnNumber + data.durationTurns,
    visual: data.borderVisual,
  };
  trump.customsBorder = border;
  trump.pendingCustomsBorderStart = null;
  game.board.visualZones.push(border);
  game.addEvent(`Customs Border established for ${data.durationTurns} turns.`, trump.team);
  return { handled: true };
}

export function basicAttackRangeBonus(_game, trump, target, position = trump) {
  if (trump.stats.id !== 'trump' || target?.team === trump.team) return 0;
  return attackCrossesBorder(position, target, trump.customsBorder)
    ? _game.abilities[abilityId].crossBorderRangeBonus
    : 0;
}

export function basicAttackRangeSearchBonus(_game, trump, target) {
  if (trump.stats.id !== 'trump' || target?.team === trump.team || !trump.customsBorder) return 0;
  return _game.abilities[abilityId].crossBorderRangeBonus;
}

export function shouldSeekPreferredAttackPosition(_game, trump, target) {
  return trump.stats.id === 'trump' && target?.team !== trump.team && Boolean(trump.customsBorder) &&
    !attackCrossesBorder(trump, target, trump.customsBorder);
}

export function isPreferredAttackPosition(_game, trump, target, position = trump) {
  return trump.stats.id === 'trump' && target?.team !== trump.team &&
    attackCrossesBorder(position, target, trump.customsBorder);
}

export function basicAttackStyle(_game, trump, target, position = trump) {
  if (trump.stats.id !== 'trump' || target?.team === trump.team) return;
  return attackCrossesBorder(position, target, trump.customsBorder) ? 'ranged' : undefined;
}

export function onBasicAttackHit(game, trump, attacker, target) {
  if (trump.stats.id !== 'trump' || !attackCrossesBorder(attacker, target, trump.customsBorder)) return;
  const data = game.abilities[abilityId];
  if (attacker.team === trump.team) {
    const stolen = Math.abs(game.loseEnergy(target, data.energyStolenPerHit, abilityId));
    if (stolen <= 0) return;
    const receiver = attacker.isTrumpEagle && attacker.summonedBy === trump
      ? trump
      : attacker.stats.usesEnergy ? attacker : null;
    if (receiver) game.gainEnergy(receiver, stolen, abilityId);
    return;
  }
  const enemyPlayer = game.players[attacker.team];
  if (!enemyPlayer) return;
  const tax = enemyPlayer.loseInk
    ? enemyPlayer.loseInk(data.enemyInkTaxPerHit)
    : Math.min(Math.max(0, enemyPlayer.ink || 0), data.enemyInkTaxPerHit);
  if (tax > 0) {
    if (!enemyPlayer.loseInk) enemyPlayer.ink -= tax;
    game.addEvent(`Customs Border taxed ${tax} Ink from the ${attacker.team === 0 ? 'blue' : 'red'} team.`, attacker.team);
  }
}

export function onTurnEnd(game, trump) {
  if (trump.stats.id !== 'trump' || !trump.customsBorder ||
      game.turns.turnNumber < trump.customsBorder.expiresAtTurn) return;
  clearBorder(game, trump, `duration expired after ${trump.customsBorder.durationTurns} turns`);
}

export default {
  abilityId,
  attackCrossesBorder,
  validateAbility,
  getCastCosts,
  cancelAbilityTargeting,
  castAbility,
  basicAttackRangeBonus,
  basicAttackRangeSearchBonus,
  basicAttackStyle,
  shouldSeekPreferredAttackPosition,
  isPreferredAttackPosition,
  onBasicAttackHit,
  onTurnEnd,
};
