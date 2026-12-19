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
