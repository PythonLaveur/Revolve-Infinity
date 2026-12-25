import { Troop } from '../../../combat/units/troop.js';
import data from '../../../stats/heroes/ninja/abilities/ninja_clones.js';

export const abilityId = 'ninja_clones';

function spawnClone(game, summoner) {
  const cloneSize = data.cloneSize;
  const cloneRadius = 14 * cloneSize;
  const clones = game.board.troops.filter(
    (troop) => troop.isClone && troop.summonedBy === summoner && troop.hp > 0,
  );
  if (clones.length >= 2) return null;
  const positions = [];
  for (const distance of [36, 48, 62, 78, 96, 116]) {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16;
      positions.push({
        x: summoner.x + Math.cos(angle) * distance,
        y: summoner.y + Math.sin(angle) * distance,
      });
    }
  }
  const position = positions.find(
    (candidate) =>
      candidate.x >= cloneRadius && candidate.x <= game.board.width - cloneRadius &&
      candidate.y >= cloneRadius && candidate.y <= game.board.height - cloneRadius &&
      !game.isBlockedByTerrain(candidate.x, candidate.y, cloneRadius, 'ground'),
  ) || { x: summoner.x, y: summoner.y };
  const clone = new Troop(summoner.stats, summoner.team, position.x, position.y);
  clone.squadId = summoner.squadId;
  clone.isClone = true;
  clone.size = cloneSize;
  clone.summonedBy = summoner;
  clone.stunned = false;
  clone.ac = clone.initialAC;
  clone.movementRemaining = 0;
  for (const effect of summoner.effects.filter((active) => active.type === 'mark-on-hit'))
    clone.addEffect({ ...effect });
  game.addTroop(clone);
  game.addEvent(`${game.teamName(clone.team)} Ninja created a shadow clone.`, clone.team);
  return clone;
}

export function onBasicAttack(game, ninja) {
  if (!ninja.isClone && ninja.effects.some((effect) =>
    effect.type === 'clone-on-hit' &&
    (effect.sourceActionType === abilityId || effect.id.startsWith(`${abilityId}-`)),
  )) spawnClone(game, ninja);
}

export default { abilityId, onBasicAttack };
