// Balance source of truth for rookie.
export const HERO_STATS = {
  "id": "rookie",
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
  "size": 1,
  "name": "Rookie",
  "icon": "R",
  "hp": 83,
  "force": 15,
  "atk": 20,
  "apt": 29,
  "armor": 45,
  "magicResist": 45,
  "range": 163.2,
  "sight": 163.2,
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "magic",
    "scaling": {
      "apt": 1
    },
    "applyRookieMark": true
  },
  "attackStyle": "ranged",
  "attackCost": 10,
  "initialAC": 10,
  "movement": 40.8,
  "inkCost": 800,
  "mass": 0.65,
  "color": "#79a9ff",
  "description": "A long-range magical marksman whose attacks mark targets and make them fragile."
};
export default HERO_STATS;
