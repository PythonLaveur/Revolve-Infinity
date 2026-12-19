import { GAME_PARAMS } from '../stats/constants/index.js';
import { JungleCamp } from './minor_monsters/camp.js';
import { jungleCampPositions } from './spawn.js';
import { tickJungleInactivityBuffs } from './rewards.js';

export const JungleSystem = (Base) => class JungleSystem extends Base {
  initializeJungle() {
    const arena = GAME_PARAMS.arena;
    this.jungleCamps = jungleCampPositions(arena, GAME_PARAMS.jungle.campCount)
      .map((position, index) => new JungleCamp(this, index, position));
    this.board.jungleCamps = this.jungleCamps;
    this.jungleStarted = false;
  }

  startJungle() {
    if (this.jungleStarted) return;
    this.jungleStarted = true;
    for (const camp of this.jungleCamps) camp.spawn();
  }

  jungleTargetsFor(team) {
    return this.jungleCamps.flatMap((camp) => camp.aliveMonsters)
      .filter((monster) => !monster.isUntargetable && monster.team !== team);
  }

  jungleMonsterAt(point) {
    return this.jungleCamps.flatMap((camp) => camp.aliveMonsters).find((monster) =>
      !monster.isUntargetable && Math.hypot(monster.x - point.x, monster.y - point.y) <= monster.collisionRadius + 8,
    ) || null;
  }

  recordJungleMonsterDamage(target, source) {
    if (!target?.stats?.isNeutralMonster) return;
    target.camp?.noteDamage(target, source);
    if (target.hp <= 0) target.camp?.onMonsterKilled(target, source);
  }

  onAPSpent(team, amount) {
    if (!this.jungleCamps) return;
    for (const camp of this.jungleCamps) camp.recordApSpent(team, amount);
  }

  tickJungle(endingTeam) {
    if (!this.jungleStarted) return;
    for (const camp of this.jungleCamps) camp.tick(endingTeam);
  }

  prepareJungleTeamTurn(team) {
    if (!this.jungleStarted) return;
    for (const camp of this.jungleCamps) camp.prepareTeamTurn(team);
  }

  finishJungleTeamTurn(team) {
    if (!this.jungleStarted) return;
    for (const camp of this.jungleCamps) camp.finishTeamTurn(team);
    tickJungleInactivityBuffs(this, team);
  }
};
