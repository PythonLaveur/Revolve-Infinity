// Balance source of truth for sentinel.
export const HERO_STATS = {
  "id": "sentinel",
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
  "name": "Sentinel",
  "icon": "S",
  "hp": 181,
  "force": 45,
  "atk": 18,
  "apt": 10,
  "armor": 75,
  "magicResist": 65,
  "range": 32,
  "sight": 143,
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 0.8
    }
  },
  "attackStyle": "melee",
  "attackCost": 8,
  "initialAC": 10,
  "movement": 24,
  "inkCost": 500,
  "mass": 1,
  "color": "#748b9e",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
