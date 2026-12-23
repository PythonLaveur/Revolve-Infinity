import { BASE_STATS, TURRET_STATS, STRUCTURE_LAYOUT } from '../stats/turrets.js';
import { GAME_PARAMS } from '../stats/constants/index.js';
import { Troop } from '../combat/units/troop.js';

class ArenaStructure extends Troop {
  constructor(stats, position, type) {
    const combatStats = {
      ...stats,
      id: type === 'base' ? 'king-tower' : `${position.layer}-tower`,
      name: type === 'base' ? 'King tower' : `${position.layer} turret`,
      isBuilding: true,
      size: stats.size,
      atk: stats.damage,
      apt: 0,
      force: 0,
      movement: 0,
      sight: stats.range,
      attackTypes: ['ground', 'air'],
      targetNeutralMonsters: false,
      targetBridgeUnits: false,
      basicAttack: { damageType: 'mixed', scaling: { atk: 1 }, canCrit: false },
    };
    super(combatStats, position.team, position.x, position.y);
    this.layer = position.layer;
    this.radius = this.collisionRadius;
    this.range = stats.range;
    this.inhibitionRangeMultiplier = stats.inhibitionRangeMultiplier;
    this.damage = stats.damage;
    this.targetable = true;
    this.type = type;
    this.isArenaStructure = true;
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
    this.visualZones = [];
    this.strikes = [];
    this.impacts = [];
    this.areaEffects = [];
    this.boundaryZones = [];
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
  setGame(game) {
    this.game = game;
    for (const structure of [...this.turrets, ...this.towers]) structure.game = game;
  }
  troopsFor(team) {
    return this.troops.filter((t) => t.team === team && t.hp > 0 && !t.burrowed);
  }
  enemyTargets(team) {
    return [
      ...this.troops.filter((t) => t.team !== team && !t.stats?.isNeutralMonster &&
        (t.directTargetable !== false || t.isDestructibleObstacle || t.stats?.isDestructibleObstacle) &&
        t.hp > 0 && !t.burrowed && !t.isUntargetable),
      ...this.turrets.filter((t) => t.team !== team && t.hp > 0),
      ...this.towers.filter((t) => t.team !== team && t.hp > 0),
    ];
  }
  removeDefeated() {
    this.troops = this.troops.filter((t) => t.hp > 0);
  }
  removeExpiredTroops(turnNumber) {
    this.troops = this.troops.filter((troop) => !Number.isFinite(troop.expiresAtTurn) || troop.expiresAtTurn > turnNumber);
  }
}
