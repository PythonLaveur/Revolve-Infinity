// Balance source of truth for Drone Foundry.
export const ABILITY = {
  "id": "reby_ranged_spawner",
  "name": "Drone Foundry",
  "troop": "reby",
  "apCost": 400,
  "acCost": 0,
  "targeting": "area",
  "precision": 1,
  "castRange": 108.8,
  "summonBuilding": "ranged",
  "buildingStats": { "id": "reby_ranged_foundry", "momentumConversionRate": 0, "momentumMaximum": 5, "momentumDecayRate": 0.1, "name": "Drone Foundry", "icon": "f", "criticalChance": 0, "criticalDamage": 0, "tenacity": 0, "size": 2, "force": 0, "atk": 0, "apt": 0, "armor": 20, "magicResist": 20, "range": 0, "sight": 0, "attackTypes": ["ground", "air"], "basicAttack": { "damageType": "physical", "scaling": {} }, "attackStyle": "none", "attackCost": 70, "initialAC": 50, "acPerTurn": 15, "movement": 0, "isBuilding": true, "bridgeClearanceRequired": true, "minionSize": "large", "mass": 3 },
  "buildingHealthScaling": {
    "hp": 0.885
  },
  "buildingLifetimeTurns": 64,
  "spawnedHpScaling": {
    "hp": 0.16
  },
  "spawnedAtkScaling": {
    "atk": 1.3
  },
  "spawnIntervalTurns": 4,
  "description": "Place a fragile allied building within 4 arena tiles of Reby. It creates one weaker Spear Goblin equivalent every 4 global turns."
};
export default ABILITY;
