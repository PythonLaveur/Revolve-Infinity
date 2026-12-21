export const abilityId = 'ninja_paralyzing_strikes';

export function onBasicAttack(game, ninja, target) {
  if (!target?.stats || target.hp <= 0 || target.isNeutralDragonTarget) return;
  const marking = ninja.effects.find((effect) =>
    effect.type === 'mark-on-hit' &&
    (effect.sourceActionType === abilityId || effect.id.startsWith(`${abilityId}-`)),
  );
  if (!marking) return;

  const marksId = `ninja-marks-${ninja.squadId || ninja.team}`;
  let marks = target.effects.find((effect) => effect.id === marksId);
  if (!marks) {
    target.addEffect({
      id: marksId,
      type: 'stacking-mark',
      displayLabel: 'Control marks',
      maxStacks: game.abilities[abilityId]?.marksToStun ?? 10,
      stacks: 0,
      remainingTurns: marking.remainingTurns,
      isNegative: true,
    });
    marks = target.effects.find((effect) => effect.id === marksId);
  }
  marks.stacks += 1;
  marks.remainingTurns = marking.remainingTurns;
  const marksToStun = game.abilities[abilityId]?.marksToStun ?? 10;
  if (marks.stacks >= marksToStun) {
    const stun = target.addEffect({
      id: `ninja-stun-${ninja.squadId || ninja.team}`,
      type: 'stun',
      remainingTurns: marking.stunDuration || 2,
    });
    if (stun) target.stun();
    target.effects = target.effects.filter((effect) => effect.id !== marksId);
  }
}

export default { abilityId, onBasicAttack };
