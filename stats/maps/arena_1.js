export const ARENA_1_PARAMS = {
  "movement": {
    "heroPathfindingBudgetMs": 5000,
    "minionPathfindingBudgetMs": 1000
  },
  "deployment": {
    "stunDurationTurns": 2,
    "manualPushBudgetMs": 3000,
    "summonPushBudgetMs": 1000,
    "summonFallbackBudgetMs": 1000,
    "summonFallbackInitialFailures": 3,
    "buildingBridgeClearance": 56
  },
  "aiming": {
    "amplitude": 0.15,
    "decayHalfLifeSeconds": 2,
    "deploymentDistance": 140,
    "aimPointIndicatorRadius": 8,
    "aimPointCrosshairRadius": 3,
    "frequencyProcess": {
      "type": "vasicek",
      "meanHz": 0.9,
      "meanReversion": 1.8,
      "volatility": 0.65,
      "minHz": 0.2,
      "maxHz": 2.4
    }
  },
  "neutralDragon": {
    "initialSpawnAfterTurns": 8,
    "respawnDelayTurns": 40
  },
  "neutralHealthRegenPerTurn": 0.1,
  "jungle": {
    "campCount": 4,
    "campRadius": 170,
    "campVisualRadius": 70,
    "campWallInset": 70,
    "randomMovementRadiusFraction": 0.5,
    "respawnDelayTurns": 30,
    "firstSpawnTurn": 1,
    "monsterPathfindingBudgetMs": 500,
    "fairyPathfindingBudgetMs": 500,
    "fairyRespawnDelayTurns": 20
  },
  "arena": {
    "width": 1512,
    "height": 616,
    "tileSize": 28,
    "riverWidth": 60,
    "bridges": [
      {
        "centerOffsetX": 0,
        "centerOffsetY": -154,
        "width": 112,
        "height": 88,
        "visualWidthMultiplier": 1.15,
        "spriteCrop": {
          "x": 0.16,
          "y": 0.17,
          "width": 0.68,
          "height": 0.64
        },
        "sprite": "arena-bridge.png"
      },
      {
        "centerOffsetX": 0,
        "centerOffsetY": 154,
        "width": 112,
        "height": 88,
        "visualWidthMultiplier": 1.15,
        "spriteCrop": {
          "x": 0.16,
          "y": 0.17,
          "width": 0.68,
          "height": 0.64
        },
        "sprite": "arena-bridge.png"
      }
    ],
    "centralHazard": {
      "lakeRadius": 98,
      "islandRadius": 56,
      "dragonNestRadius": 28,
      "smallBridgeWidth": 56,
      "slowMovementMultiplier": 0.7,
      "pathfindingPenalty": 1.3,
      "warningAfterTurns": 320,
      "warningDurationTurns": 6
    },
    "kingTowerDepthFromEdge": 112,
    "innerTurretDepthFromEdge": 182,
    "outerTurretDepthFromEdge": 490,
    "turretLaneOffsetY": 154
  }
};
export default ARENA_1_PARAMS;
