// Balance source of truth for medic.
export const HERO_STATS = {
  "id": "medic",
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
  "name": "Medic",
  "icon": "M",
  "hp": 93,
  "force": 10,
  "atk": 70,
  "apt": 10,
  "armor": 45,
  "magicResist": 55,
  "range": 20,
  "sight": 143,
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 3
    }
  },
  "attackStyle": "melee",
  "attackCost": 30,
  "initialAC": 20,
  "movement": 36,
  "inkCost": 600,
  "mass": 1,
  "color": "#7eb9aa",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
