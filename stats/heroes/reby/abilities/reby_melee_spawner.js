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
