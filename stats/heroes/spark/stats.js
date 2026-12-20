// Balance source of truth for spark.
export const HERO_STATS = {
  "id": "spark",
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
  "name": "Spark",
  "icon": "S",
  "hp": 124,
  "force": 12,
  "atk": 50,
  "apt": 10,
  "armor": 25,
  "magicResist": 35,
  "range": 140,
  "sight": 143,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "magic",
    "scaling": {
      "atk": 4
    }
  },
  "attackStyle": "ranged",
  "attackCost": 40,
  "initialAC": 10,
  "movement": 28,
  "inkCost": 1200,
  "mass": 1,
  "color": "#d8b85b",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
