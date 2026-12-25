import { HERO_STATS } from '../../stats/heroes/minato/index.js';
import { PASSIVE_STATS } from '../../stats/heroes/minato/passive.js';
export const heroId = 'minato';
export { HERO_STATS };
export function onDeployed(game, minato) {
  minato.minatoPassiveTriggered = false;
  minato.minatoDeploymentGeneration = (minato.minatoDeploymentGeneration || 0) + 1;
}
export function onPostMovementFrame(game, minato) {
  if (minato.stats.id !== heroId || minato.minatoPassiveTriggered) return;
  const river = game.board.river;
  const dx = Math.max(river.x - minato.x, 0, minato.x - (river.x + river.w));
  if (Math.hypot(dx, 0) > PASSIVE_STATS.riverEdgeDistance) return;
  minato.minatoPassiveTriggered = true;
  minato.addEffect({
    id: `minato-shark-surf-${minato.id}-${minato.minatoDeploymentGeneration || 0}`,
    type: 'move-speed', multiplier: PASSIVE_STATS.movementMultiplier,
    remainingTurns: PASSIVE_STATS.durationTurns, sourceUnit: minato,
    sourceActionType: 'minato_passive', displayLabel: 'SHAAARK SURFEEER',
  });
}
export default function createPassiveBehavior() { return { onDeployed, onPostMovementFrame }; }
