export const abilityId = 'trump_dragon_blessing';

function makeBlessingEffect(dragon, data) {
  return {
    id: `${data.id}-${dragon.trumpDragonElement}-${dragon.id}`,
    type: 'buff',
    displayLabel: data.name,
    elementalStackEquivalent: { element: dragon.trumpDragonElement, count: data.equivalentStacks },
    remainingTurns: data.duration,
    sourceUnit: dragon,
  };
}

export function castAbility(game, dragon, data) {
  for (const ally of game.board.troops) {
    if (ally.team !== dragon.team || ally.hp <= 0 || ally.burrowed) continue;
    if (Math.hypot(ally.x - dragon.x, ally.y - dragon.y) - ally.collisionRadius - dragon.collisionRadius > dragon.attackRange)
      continue;
    ally.addEffect(makeBlessingEffect(dragon, data));
  }
  game.addEvent(`${data.name} blessed nearby allies for ${data.duration} turns.`, dragon.team);
  return { handled: true };
}

export default { abilityId, castAbility };
