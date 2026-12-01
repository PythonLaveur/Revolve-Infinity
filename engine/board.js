import { BASE_STATS, TURRET_STATS, STRUCTURE_LAYOUT } from '../data/stats/turrets.js';
import { RADIUS_PER_SIZE } from '../units/stats.js';
import { GAME_PARAMS } from '../data/game_parameters.js';
import { EffectSystem } from './effect_system.js';

class ArenaStructure {
  constructor(stats, position, type) {
    Object.assign(this, stats, position);
    this.radius = stats.size * RADIUS_PER_SIZE;
    this.maxHp = stats.hp;
    this.focus = null;
    this.targetable = true;
    this.type = type;
    this.isArenaStructure = true;
    this.ac = stats.initialAC;
    this.effects = [];
    this.stunned = false;
    this.game = null;
  }

  get acGenerationMultiplier() {
    return this.effects
      .filter((effect) => effect.type === 'ac-generation')
      .reduce((multiplier, effect) => multiplier * effect.multiplier, 1);
  }

  addEffect(effect) {
    return EffectSystem.apply(this, effect);
  }

  tickEffects() {
    EffectSystem.tickTurns(this);
  }
}

export class Board {
  constructor() {
    const {
      width, height, riverWidth, bridges, centralHazard,
    } = GAME_PARAMS.arena;
    this.width = width;
    this.height = height;
    this.troops = [];
    this.projectiles = [];
    this.attackAnimations = [];
    this.zones = [];
    this.strikes = [];
    this.impacts = [];
    this.areaEffects = [];
    this.grassPatches = [];
    this.jungleCamps = [];
    this.river = { x: (width - riverWidth) / 2, y: 0, w: riverWidth, h: height };
    this.bridges = bridges.map((bridge) => ({
      x: width / 2 + (bridge.centerOffsetX || 0) - bridge.width / 2,
      y: height / 2 + bridge.centerOffsetY - bridge.height / 2,
      w: bridge.width,
      h: bridge.height,
      visualWidthMultiplier: bridge.visualWidthMultiplier || 1,
      spriteCrop: bridge.spriteCrop,
      sprite: bridge.sprite,
    }));
    const center = { x: width / 2, y: height / 2 };
    const smallBridgeHalfWidth = centralHazard.smallBridgeWidth / 2;
    this.centralHazard = {
      ...centralHazard,
      ...center,
      phase: 'dormant',
      warningTurnsRemaining: centralHazard.warningDurationTurns,
      smallBridges: [
        {
          x: center.x - centralHazard.lakeRadius,
          y: center.y - smallBridgeHalfWidth,
          w: centralHazard.lakeRadius - centralHazard.islandRadius,
          h: centralHazard.smallBridgeWidth,
          side: 'left',
        },
        {
          x: center.x + centralHazard.islandRadius,
          y: center.y - smallBridgeHalfWidth,
          w: centralHazard.lakeRadius - centralHazard.islandRadius,
          h: centralHazard.smallBridgeWidth,
          side: 'right',
        },
      ],
    };
    this.terrains = [];
    this.towers = STRUCTURE_LAYOUT.base.map((position) => new ArenaStructure(BASE_STATS, position, 'base'));
    this.turrets = STRUCTURE_LAYOUT.turrets.map((position) => new ArenaStructure(TURRET_STATS, position, 'turret'));
  }
  addTroop(troop) {
    troop.game = this.game || null;
    this.troops.push(troop);
  }
  troopsFor(team) {
    return this.troops.filter((t) => t.team === team && t.hp > 0 && !t.burrowed);
  }
  enemyTargets(team) {
    return [
      ...this.troops.filter((t) => t.team !== team && !t.stats?.isNeutralMonster && t.hp > 0 && !t.burrowed && !t.isUntargetable),
      ...this.turrets.filter((t) => t.team !== team && t.hp > 0),
      ...this.towers.filter((t) => t.team !== team && t.hp > 0),
    ];
  }
  removeDefeated() {
    this.troops = this.troops.filter((t) => t.hp > 0);
  }
}
