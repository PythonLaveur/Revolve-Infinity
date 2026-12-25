// Balance source of truth for Guard Foundry.
export const ABILITY = {
  "id": "reby_melee_spawner",
  "name": "Guard Foundry",
  "troop": "reby",
  "apCost": 500,
  "acCost": 0,
  "targeting": "area",
  "precision": 1,
  "castRange": 108.8,
  "summonBuilding": "melee",
  "buildingStats": { "id": "reby_melee_foundry", "momentumConversionRate": 0, "momentumMaximum": 5, "momentumDecayRate": 0.1, "name": "Guard Foundry", "icon": "g", "criticalChance": 0, "criticalDamage": 0, "tenacity": 0, "size": 2, "force": 0, "atk": 0, "apt": 0, "armor": 20, "magicResist": 20, "range": 0, "sight": 0, "attackTypes": ["ground", "air"], "basicAttack": { "damageType": "physical", "scaling": {} }, "attackStyle": "none", "attackCost": 70, "initialAC": 50, "acPerTurn": 15, "movement": 0, "isBuilding": true, "bridgeClearanceRequired": true, "minionSize": "large", "mass": 3 },
  "buildingHealthScaling": {
    "hp": 0.885
  },
  "buildingLifetimeTurns": 64,
  "spawnedHpScaling": {
    "hp": 0.55
  },
  "spawnedAtkScaling": {
    "atk": 1.5
  },
  "spawnIntervalTurns": 13,
  "description": "Place a fragile allied building within 4 arena tiles of Reby. It creates one weaker Barbarian Hut equivalent melee guard about every 10 seconds."
};
export default ABILITY;
