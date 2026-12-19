export const abilityId = 'ninja_shuriken_fan';

export function activateAbility(game, ninja, data) {
  if (!data.magicPenBuff) return false;
  const members = ninja.squadId
    ? game.board.troops.filter((unit) => unit.squadId === ninja.squadId && unit.hp > 0)
    : [ninja];
  for (const member of members)
    member.addEffect({ id: `${data.id}-active`, type: 'magic-penetration', amount: data.magicPenBuff, remainingTurns: data.duration });
  return true;
}

export default { abilityId, activateAbility };
