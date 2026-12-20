// Balance source of truth for artificer.
export const HERO_STATS = {
  "id": "artificer",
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
  "name": "Artificer",
  "icon": "A",
  "hp": 132,
  "force": 22,
  "atk": 18,
  "apt": 10,
  "armor": 50,
  "magicResist": 45,
  "range": 90,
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
  "movement": 28,
  "inkCost": 600,
  "mass": 1,
  "color": "#ad826b",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
