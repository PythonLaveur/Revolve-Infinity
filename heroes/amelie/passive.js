import { PASSIVE_STATS } from '../../stats/heroes/amelie/index.js';
import { HERO_STATS } from '../../stats/heroes/amelie/index.js';
import { EFFECT_ICON_URLS } from '../../assets/heroes/effect_icons.js';
export { HERO_STATS };
export const heroId = 'amelie';

export function onBasicAttack(game, amelie, target) {
  if (amelie.stats.id !== heroId || !target || target.hp <= 0) return;
  const marks = target.effects.filter((effect) =>
    effect.type === 'amelie-baffe' && effect.sourceUnit === amelie,
  );
  for (const mark of marks) mark.remainingTurns = PASSIVE_STATS.baffeDurationTurns;
  let mark = marks[0];
  if (!mark) {
    mark = target.addEffect({
      id: `amelie-baffe-${amelie.id}-${target.id}`,
      type: 'amelie-baffe',
      category: 'debuff',
      displayLabel: 'Baffe',
      iconUrl: EFFECT_ICON_URLS.amelieBaffe,
      stacks: 0,
      remainingTurns: PASSIVE_STATS.baffeDurationTurns,
      sourceUnit: amelie,
      sourceActionType: 'amelie-basic-attack',
    });
  }
  // Effect application can be rejected for immune targets (notably the neutral
  // dragon). Do not treat the rejection sentinel as a live stackable effect.
  if (!mark) return;
  mark.stacks = (mark.stacks || 0) + 1;
  if (mark.stacks < PASSIVE_STATS.baffeStacksForBurst) return;
  target.effects = target.effects.filter((effect) => effect !== mark);
  game.damageWithAbility({
    id: 'amelie-baffe-burst', troop: heroId, targeting: 'unit', damageType: 'physical',
    scaling: { atk: PASSIVE_STATS.baffeBurstAtkScaling },
    flatArmorPenetrationFromTargetFraction: 1,
  }, amelie, target);
  game.knockbackTarget(amelie, target,
    amelie.effectiveAttributes.force * PASSIVE_STATS.baffeKnockbackForceMultiplier);
  if (target.knockbackWaypoints?.length) {
    amelie.waypoints = target.knockbackWaypoints.map((point) => ({ ...point }));
    amelie.ignoreUnitCollisions = true;
    amelie.resolveUnitCollisionsOnStop = true;
  }
  game.board.attackAnimations.push({
    kind: 'impact-sprite', spriteKey: 'amelieBaffeHit', x: target.x, y: target.y,
    size: target.collisionRadius * 2.4,
    elapsed: 0,
    duration: PASSIVE_STATS.baffeImpactDurationSeconds,
  });
}

export function onPsychologicalDamageBurst(game, amelie, source, target, type) {
  if (amelie.stats.id !== heroId || source !== amelie || type !== 'opprobrium' || target.team === amelie.team) return;
  game.applyHealing(amelie, amelie.maxHp * PASSIVE_STATS.healthRegenPerOpprobriumBurstFraction, amelie);
}

export function onTurnEnd(game, amelie) {
  if (amelie.stats.id !== heroId || amelie.hp <= 0) return;
  const cameraActive = amelie.effects.some((effect) => effect.type === 'amelie-camera');
  const personalRegenMultiplier = cameraActive ? 2 : 1;
  game.applyHealing(
    amelie,
    amelie.maxHp * PASSIVE_STATS.healthRegenPerGlobalTurnFraction * personalRegenMultiplier,
    amelie,
  );
  for (const ally of game.board.troops) {
    if (ally.team !== amelie.team || ally.hp <= 0 || ally === amelie) continue;
    const shared = ally.effects.find((effect) =>
      effect.type === 'amelie-shared-regeneration' && effect.sourceUnit === amelie,
    );
    if (!shared) continue;
    const shield = ally.effects.find((effect) =>
      effect.type === 'shield' && effect.sourceUnit === amelie && effect.id.startsWith('amelie_selfie_solidaire-'),
    );
    if (shield) game.applyHealing(ally, amelie.maxHp * PASSIVE_STATS.healthRegenPerGlobalTurnFraction, amelie);
  }
}

export default function createPassiveBehavior() {
  return { heroId, passiveStats: PASSIVE_STATS, onTurnEnd, onBasicAttack, onPsychologicalDamageBurst };
}
