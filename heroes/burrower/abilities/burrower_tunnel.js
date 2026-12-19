export const abilityId = 'burrower_tunnel';

export function castAbility(_game, burrower, data, context) {
  if (!data.burrowTurns) return null;
  burrower.burrowed = true;
  burrower.burrowDestination = { x: context.x, y: context.y };
  burrower.burrowTurns = data.burrowTurns;
  burrower.nextAttackDuration = data.nextAttackDuration;
  burrower.burrowAbilityId = data.id;
  burrower.focus = null;
  burrower.waypoints = [];
  burrower.dashingTo = null;
  return { handled: true };
}

export default { abilityId, castAbility };
