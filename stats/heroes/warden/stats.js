// Balance source of truth for warden.
export const HERO_STATS = {
  "id": "warden",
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
  "name": "Warden",
  "icon": "W",
  "hp": 165,
  "force": 40,
  "atk": 18,
  "apt": 10,
  "armor": 70,
  "magicResist": 60,
  "range": 34,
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
  "movement": 26,
  "inkCost": 700,
  "mass": 1,
  "color": "#7e9dbc",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
