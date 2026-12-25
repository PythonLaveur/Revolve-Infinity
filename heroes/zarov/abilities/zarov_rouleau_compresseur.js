import data from '../../../stats/heroes/zarov/abilities/zarov_rouleau_compresseur.js';
import { collisionRadiusOf } from '../../../combat/units/stats.js';
import { effectWeightOf } from '../../../combat/units/effect_weight.js';
import { EffectSystem } from '../../../combat/effects/system.js';
import { HERO_STATS } from '../../../stats/heroes/zarov/index.js';
import { EFFECT_ICON_URLS } from '../../../assets/heroes/effect_icons.js';

export const abilityId = data.id;

export function castAbility(game, zarov, ability) {
  if (ability.id !== abilityId) return null;
  zarov.addEffect({
    id: `${abilityId}-${zarov.id}`,
    type: 'move-speed', category: 'buff', displayLabel: 'Rouleau compresseur',
    iconUrl: EFFECT_ICON_URLS.zarovBanner,
    multiplier: 1,
    momentumConversionRateBonus: HERO_STATS.roller.momentumConversionRateBonus,
    manualControlDisabled: true,
    manualAbilitiesAllowed: true,
    remainingTurns: HERO_STATS.roller.durationTurns,
    sourceUnit: zarov,
    sourceActionType: abilityId,
  });
  return { handled: true };
}

function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 1e-8) return Math.hypot(point.x - start.x, point.y - start.y);
  const projection = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - start.x - projection * dx, point.y - start.y - projection * dy);
}

export function onPostMovementFrame(game, zarov, movementStartPositions) {
  const roller = zarov.effects.find((effect) => effect.sourceActionType === abilityId);
  if (zarov.stats?.id !== 'zarov' || zarov.hp <= 0 || !roller) return;
  const start = movementStartPositions?.get?.(zarov);
  if (!start) return;
  if (zarov.zarovRollerHitTurn !== game.turns.turnNumber) {
    zarov.zarovRollerHitTurn = game.turns.turnNumber;
    zarov.zarovRollerHitIds = new Set();
  }
  for (const target of game.board.troops) {
    const zarovMass = Math.max(0.1, Number(zarov.mass) || Number(zarov.stats.mass) || 1);
    const targetMass = Math.max(0.1, Number(target.mass) || Number(target.stats.mass) || 1);
    if (target.team === zarov.team || target.hp <= 0 || target.stats?.isBuilding ||
      targetMass >= zarovMass || target.isUntargetable || zarov.zarovRollerHitIds.has(target.id)) continue;
    if (distanceToSegment(target, start, zarov) > collisionRadiusOf(target) + collisionRadiusOf(zarov)) continue;
    zarov.zarovRollerHitIds.add(target.id);
    const massRoot = Math.sqrt(zarovMass / targetMass);
    const thresholdDamage = HERO_STATS.roller.crushDamagePerMassRoot * massRoot;
    const execute = target.hp <= thresholdDamage;
    game.damageWithAbility({
      id: abilityId, troop: 'zarov', targeting: 'unit',
      damage: execute ? target.hp : thresholdDamage,
      damageType: execute ? 'true' : 'physical',
    }, zarov, target);
    if (target.hp <= 0 || execute) continue;
    const slow = Math.min(0.85, HERO_STATS.roller.slowPercentPerMassRoot * massRoot / 100);
    target.addEffect({
      id: `${abilityId}-slow-${zarov.id}-${target.id}`,
      type: 'move-speed', category: 'debuff', displayLabel: 'Écrasé par Zarov',
      iconUrl: EFFECT_ICON_URLS.zarovBanner,
      multiplier: Math.max(HERO_STATS.roller.minimumSlowMultiplier, 1 - slow),
      remainingTurns: HERO_STATS.roller.slowDurationTurns,
      effectWeight: effectWeightOf(target),
      sourceUnit: zarov,
      sourceActionType: abilityId,
    });
  }
}

export function onEffectExpired(_game, zarov, target, effect) {
  if (target !== zarov || effect.sourceActionType !== abilityId) return;
  EffectSystem.remove(zarov, (active) => active === effect);
}

export default { abilityId, castAbility, onPostMovementFrame, onEffectExpired };
