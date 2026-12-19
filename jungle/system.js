import { GAME_PARAMS } from '../stats/constants/index.js';
import { JungleCamp } from './minor_monsters/camp.js';
import { jungleCampPositions } from './spawn.js';
import { JungleWanderers } from './minor_monsters/wanderers.js';

export const JungleSystem = (Base) => class JungleSystem extends Base {
  initializeJungle() {
    const arena = GAME_PARAMS.arena;
    this.jungleCamps = jungleCampPositions(arena, GAME_PARAMS.jungle.campCount)
      .map((position, index) => new JungleCamp(this, index, position));
    this.board.jungleCamps = this.jungleCamps;
    this.jungleWanderers = new JungleWanderers(this);
    this.jungleStarted = false;
  }

  startJungle() {
    if (this.jungleStarted) return;
    this.jungleStarted = true;
    for (const camp of this.jungleCamps) camp.spawn();
    this.jungleWanderers.spawn();
  }

  jungleTargetsFor(team) {
    return [...this.jungleCamps.flatMap((camp) => camp.aliveMonsters), ...this.jungleWanderers.aliveCreatures]
      .filter((monster) => !monster.isUntargetable && monster.team !== team);
  }

  jungleMonsterAt(point) {
    return [...this.jungleCamps.flatMap((camp) => camp.aliveMonsters), ...this.jungleWanderers.aliveCreatures].find((monster) =>
      !monster.isUntargetable && Math.hypot(monster.x - point.x, monster.y - point.y) <= monster.collisionRadius + 8,
    ) || null;
  }

  recordJungleMonsterDamage(target, source) {
    if (!target?.stats?.isNeutralMonster) return;
    target.camp?.noteDamage(target, source);
    if (target.hp <= 0) {
      if (target.camp) target.camp.onMonsterKilled(target, source);
      else if (this.isJungleWanderer(target)) this.jungleWanderers?.onDeath(target, source);
    }
  }

  onAPSpent(team, amount) {
    if (!this.jungleCamps) return;
    for (const camp of this.jungleCamps) camp.recordApSpent(team, amount);
  }

  tickJungle(endingTeam) {
    if (!this.jungleStarted) return;
    for (const camp of this.jungleCamps) camp.tick(endingTeam);
    this.jungleWanderers.tick();
  }

  prepareJungleTeamTurn(team) {
    if (!this.jungleStarted) return;
    for (const camp of this.jungleCamps) camp.prepareTeamTurn(team);
  }

  finishJungleTeamTurn(team) {
    if (!this.jungleStarted) return;
    for (const camp of this.jungleCamps) camp.finishTeamTurn(team);
  }

  updateJungleRewardZones() { this.jungleWanderers.updateRewardZones(); }
  jungleRewardZonesFor(unit) { return this.jungleWanderers.activeZonesFor(unit); }
  junglePenetrationPenaltyFor(unit, attribute) { return this.jungleWanderers.penetrationPenaltyFor(unit, attribute); }
  jungleRewardDefenseMultiplierFor(unit, attribute) { return this.jungleWanderers.rewardZoneDefenseMultiplierFor(unit, attribute); }
  isJungleWanderer(unit) { return Boolean(unit?.wanderer); }
  get jungleRewardZones() { return this.jungleWanderers?.rewardZones || []; }
};
