import { GAME_PARAMS } from '../../data/game_parameters.js';
import { NeutralDragon } from './monsters/dragon.js';

export const NeutralDragonSystem = (Base) => class NeutralDragonSystem extends Base {
  neutralDragonTargetFor(team) {
    return this.neutralDragon?.targetFor(team) || null;
  }
  neutralDragonAt(point, team = this.turns.currentTeam) {
    const target = this.neutralDragonTargetFor(team);
    return target && Math.hypot(target.x - point.x, target.y - point.y) <= target.collisionRadius + 8
      ? target
      : null;
  }
  setHuntLevel(team, requestedLevel) {
    const player = this.players[team];
    if (!player || team !== this.turns.currentTeam || this.phase !== 'battle' || this.winner !== null) return false;
    const result = player.setHuntLevel(requestedLevel);
    if (!result.success) {
      this.message = `Need ${result.cost} AP to change Hunting Strategy to ${result.level.toFixed(1)}`;
      return false;
    }
    if (this.neutralDragon?.targets[team]) this.neutralDragon.targets[team].stats.aggro = result.level;
    for (const unit of this.board.troops) {
      if (unit.team === team && unit.hp > 0 && !unit.stats.isBuilding)
        unit.validateFocus(this.targetsFor(unit));
    }
    this.addEvent(`${this.teamName(team)} set Hunting Strategy to ${result.level.toFixed(1)}${result.cost ? ` (−${result.cost} AP)` : ''}.`, team);
    return true;
  }
  announceNeutralDragon(dragon, event) {
    const message = event === 'spawn'
      ? `${dragon.variant.name} has spawned!`
      : event === 'vortex'
        ? `${dragon.variant.name} was swallowed by the vortex!`
        : `${dragon.variant.name} has been defeated!`;
    const { width, height } = this.board;
    const radius = Math.max(
      Math.hypot(dragon.x, dragon.y),
      Math.hypot(width - dragon.x, dragon.y),
      Math.hypot(dragon.x, height - dragon.y),
      Math.hypot(width - dragon.x, height - dragon.y),
    );
    const duration = 2.2;
    this.board.impacts.push({
      kind: 'dragon-wave',
      x: dragon.x,
      y: dragon.y,
      radius,
      color: dragon.variant.waveColor,
      message,
      duration,
      remainingSeconds: duration,
    });
    this.shakeTimer = Math.max(this.shakeTimer, 0.45);
    this.addEvent(message, null);
  }
  tickNeutralDragon(endingTeam = null) {
    const hazard = this.board.centralHazard;
    if (hazard.phase === 'dormant' && !this.neutralDragon?.alive && this.turns.turnNumber >= this.neutralDragonRespawnAt) {
      this.neutralDragon = new NeutralDragon(this, this.neutralDragonNextVariantIndex);
      this.neutralDragonCollapseDelayLogged = false;
      this.announceNeutralDragon(this.neutralDragon, 'spawn');
    }
    if (!this.neutralDragon?.alive) return;
    this.neutralDragon.selectFocus(0);
    this.neutralDragon.selectFocus(1);
    for (const team of [0, 1]) {
      if (this.neutralDragon.isEnragedAgainst(team) && !this.neutralDragon.focusByTeam[team])
        this.neutralDragon.lastDamageTurnByTeam[team] = null;
    }
    if (endingTeam === null) return;
    for (const team of [0, 1]) {
      const bar = this.neutralDragon.bars[team];
      if (!this.neutralDragon.isEnragedAgainst(team) && bar.hp > 0) {
        bar.hp = Math.min(bar.maxHp, bar.hp + bar.maxHp * GAME_PARAMS.neutralHealthRegenPerTurn);
      }
    }
    const targetTeam = 1 - endingTeam;
    if (this.neutralDragon.isEnragedAgainst(targetTeam)) this.neutralDragon.damageTeamAtIsland(targetTeam, this);
  }
};
