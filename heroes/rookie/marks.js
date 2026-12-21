export function applyRookieMark(game, rookie, target) {
  if (rookie?.stats.id !== 'rookie' || !target?.stats || target.hp <= 0 || target.isNeutralDragonTarget) return;
  const fragile = target.effects.find((effect) => effect.type === 'fragile');
  if (fragile) {
    fragile.remainingTurns = 6;
    fragile.sourceTeam = rookie.team;
    return;
  }
  const markId = `rookie-mark-${rookie.team}`;
  let marks = target.effects.find((effect) => effect.id === markId);
  if (!marks) {
    target.addEffect({ id: markId, type: 'stacking-mark', displayLabel: 'Marks', maxStacks: 3, stacks: 0 });
    marks = target.effects.find((effect) => effect.id === markId);
  }
  marks.stacks += 1;
  if (marks.stacks < 3) return;
  target.effects = target.effects.filter((effect) => effect.id !== markId);
  target.addEffect({ id: 'rookie-fragile', type: 'fragile', sourceTeam: rookie.team, remainingTurns: 6 });
  game.addEvent(`${game.teamName(rookie.team)} Rookie made ${target.stats.name} fragile for 6 turns.`, rookie.team);
}
