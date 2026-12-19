import { GAME_PARAMS } from '../../stats/constants/index.js';

export default {
  onDeath({ system, fairy, killer }) {
    system.createWandererRewardZone(fairy, killer);
  },
  onAllyEntry({ system, zone, unit }) {
    system.reduceControlEffects(unit, zone.config.controlDurationReduction);
    const animation = zone.config.entryAnimation;
    if (animation) {
      system.game.board.areaEffects.push({
        kind: 'amnesty-aura-trigger',
        x: unit.x,
        y: unit.y,
        radius: GAME_PARAMS.arena.tileSize * animation.radiusTiles,
        color: zone.config.color,
        duration: animation.durationSeconds,
        remainingSeconds: animation.durationSeconds,
      });
    }
  },
};
