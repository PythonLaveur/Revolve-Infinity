import { HERO_STATS } from '../../stats/heroes/rayka/index.js';
export { HERO_STATS };
export const heroId = 'rayka';

export function createRaykaThunderstorm(game, rayka, x, y, overrides = {}) {
  const empowerment = rayka.effects.find(
    (effect) => effect.type === 'rayka-storm-empower' && effect.remainingTurns > 0,
  );
  const multiplier = overrides.damageMultiplier ?? empowerment?.stormMultiplier ?? 1;
  const radius = overrides.radius ?? rayka.stats.basicAttack.thunderstormRadius * multiplier;
  const duration = overrides.duration ?? (empowerment ? 4 : rayka.stats.basicAttack.thunderstormDuration);
  const zone = {
    id: `rayka-storm-${game.squadCounter++}`,
    abilityId: 'rayka_storm',
    caster: rayka,
    team: rayka.team,
    x,
    y,
    radius,
    remainingTurns: duration,
    damagePerTurnScaling: rayka.stats.basicAttack.scaling,
    damageMultiplier: multiplier,
    affectsStructures: true,
    structureDamageMultiplier: 0.5,
    chainOnStructures: overrides.chainOnBuildings ?? true,
    chainedStructures: new Set(),
    visualizeDamage: false,
    visual: {
      fill: 'rgba(41, 153, 223, 0.17)',
      stroke: '#ffe27a',
      lineWidth: 4,
      dash: [14, 7],
      innerRadiusMultiplier: 0.72,
      label: 'THUNDERSTORM',
    },
  };
  game.board.zones.push(zone);
  return zone;
}
export function beforeBasicAttack(game, rayka, target, profile) {
  if (!profile.thunderstorm) return null;
  createRaykaThunderstorm(game, rayka, target.x, target.y);
  rayka.focus = target;
  return { handled: true, result: 0 };
}

export function onTurnStart(_game, rayka) { rayka.energyGeneratedThisTurn = false; }
export function onTurnEnd(_game, rayka) {
  if (rayka.energyGeneratedThisTurn) rayka.energyIdleTurns = 0;
  else {
    rayka.energyIdleTurns += 1;
    if (rayka.energyIdleTurns > (rayka.stats.resourceDecayGraceTurns ?? 2))
      rayka.energy *= rayka.stats.resourceDecayMultiplier ?? 0.9;
  }
}
export function onHealthDamage(_game, rayka, target, _source, healthDamage) {
  if (rayka.hp <= 0 || rayka.burrowed || rayka.team === target?.team || !target?.stats) return;
  for (const effect of rayka.effects.filter((active) => active.type === 'damage-to-shield')) {
    if (rayka.distanceToEdge(target) > effect.triggerRadius) continue;
    const shieldId = `${effect.id}-generated`;
    let shield = rayka.effects.find((active) => active.id === shieldId);
    if (!shield) {
      rayka.addEffect({ id: shieldId, type: 'shield', remainingAmount: 0, remainingTurns: effect.remainingTurns });
      shield = rayka.effects.find((active) => active.id === shieldId);
    }
    shield.remainingAmount += healthDamage * effect.multiplier;
  }
}
export function attackLog(game, rayka, targetName) {
  return `${game.teamName(rayka.team)} ${rayka.stats.name} summoned a thunderstorm at ${targetName}`;
}
export default function createHeroBehavior() {
  return { heroId, createRaykaThunderstorm, beforeBasicAttack, onTurnStart, onTurnEnd, onHealthDamage, attackLog };
}
