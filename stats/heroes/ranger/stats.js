// Balance source of truth for ranger.
export const HERO_STATS = {
  "id": "ranger",
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1,
  "aggro": 1,
  "preferredTargetTag": "any",
  "buildingDamageModifier": 1,
  "size": 1,
  "name": "Ranger",
  "icon": "R",
  "hp": 104,
  "force": 15,
  "atk": 18,
  "apt": 10,
  "armor": 35,
  "magicResist": 30,
  "range": 150,
  "sight": 143,
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 0.9
    }
  },
  "attackStyle": "ranged",
  "attackCost": 0.9,
  "initialAC": 10,
  "movement": 38,
  "inkCost": 400,
  "mass": 1,
  "color": "#83b48d",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
