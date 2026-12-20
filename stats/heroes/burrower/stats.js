// Balance source of truth for burrower.
export const HERO_STATS = {
  "id": "burrower",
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
  "size": 1.5,
  "name": "Burrower",
  "icon": "D",
  "hp": 130,
  "force": 25,
  "atk": 24,
  "apt": 10,
  "armor": 65,
  "magicResist": 30,
  "range": 32.6,
  "sight": 143,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 1.3
    }
  },
  "attackStyle": "melee",
  "flatArmorPen": 30,
  "structureDamageMultiplier": 0.5,
  "mass": 1.5,
  "attackCost": 13,
  "initialAC": 13,
  "movement": 61.2,
  "inkCost": 600,
  "color": "#bb8f67",
  "description": "A fast melee burrower with fixed armor penetration and tunnel ambush abilities."
};
export default HERO_STATS;
