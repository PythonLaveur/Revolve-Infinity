// Balance source of truth for duelist.
export const HERO_STATS = {
  "id": "duelist",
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
  "name": "Duelist",
  "icon": "D",
  "hp": 151,
  "force": 30,
  "atk": 21,
  "apt": 10,
  "armor": 35,
  "magicResist": 35,
  "range": 30,
  "sight": 143,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 1.6
    }
  },
  "attackStyle": "melee",
  "attackCost": 16,
  "initialAC": 10,
  "movement": 100,
  "inkCost": 1200,
  "mass": 1,
  "color": "#b18aca",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
