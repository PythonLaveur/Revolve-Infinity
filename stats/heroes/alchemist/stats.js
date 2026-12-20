// Balance source of truth for alchemist.
export const HERO_STATS = {
  "id": "alchemist",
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
  "name": "Alchemist",
  "icon": "A",
  "hp": 109,
  "force": 15,
  "atk": 16,
  "apt": 10,
  "armor": 35,
  "magicResist": 50,
  "range": 110,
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
  "attackStyle": "ranged",
  "attackCost": 8,
  "initialAC": 10,
  "movement": 34,
  "inkCost": 600,
  "mass": 1,
  "color": "#a4a25c",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
