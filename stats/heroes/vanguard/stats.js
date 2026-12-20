// Balance source of truth for vanguard.
export const HERO_STATS = {
  "id": "vanguard",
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
  "size": 1.6,
  "name": "Vanguard",
  "icon": "V",
  "hp": 256,
  "force": 70,
  "atk": 22,
  "apt": 10,
  "armor": 80,
  "magicResist": 35,
  "range": 32,
  "sight": 143,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 1.8,
      "force": 0.2
    }
  },
  "attackStyle": "melee",
  "attackCost": 18,
  "initialAC": 10,
  "movement": 25,
  "inkCost": 1400,
  "mass": 1,
  "color": "#cf756d",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
