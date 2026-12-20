// Balance source of truth for scout.
export const HERO_STATS = {
  "id": "scout",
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
  "name": "Scout",
  "icon": "S",
  "hp": 85,
  "force": 12,
  "atk": 18,
  "apt": 10,
  "armor": 25,
  "magicResist": 30,
  "range": 50,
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
  "movement": 55,
  "inkCost": 200,
  "mass": 1,
  "color": "#bd8f67",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
