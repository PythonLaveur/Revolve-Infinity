// Balance source of truth for reby.
export const HERO_STATS = {
  "id": "reby",
  "momentumConversionRate": 0,
  "momentumMaximum": 5,
  "momentumDecayRate": 0.1,
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1,
  "aggro": 1,
  "preferredTargetTag": "any",
  "buildingDamageModifier": 1,
  "size": 2,
  "name": "Reby",
  "icon": "R",
  "hp": 138,
  "force": 20,
  "atk": 12,
  "apt": 10,
  "armor": 50,
  "magicResist": 40,
  "range": 0,
  "sight": 0,
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {}
  },
  "attackStyle": "none",
  "attackCost": 0,
  "initialAC": 0,
  "movement": 0,
  "isBuilding": true,
  "buildingLifetimeTurns": 45,
  "spawnIntervalTurns": 13,
  "inkCost": 800,
  "mass": 3,
  "color": "#f0a36b",
  "description": "An immobile Furnace-like building that launches a wave of three autonomous kamikaze drones every 13 global turns."
};
export default HERO_STATS;
