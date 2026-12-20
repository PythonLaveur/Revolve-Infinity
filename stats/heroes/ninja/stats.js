// Balance source of truth for ninja.
export const HERO_STATS = {
  "id": "ninja",
  "momentumConversionRate": 0,
  "momentumMaximum": 5,
  "momentumDecayRate": 0.1,
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1,
  "aggro": 0.8,
  "preferredTargetTag": "any",
  "buildingDamageModifier": 1,
  "size": 0.8,
  "cloneSize": 0.5,
  "name": "Ninja",
  "icon": "N",
  "squadSize": 7,
  "minionSize": "small",
  "hp": 16,
  "force": 5,
  "atk": 10,
  "apt": 29,
  "armor": 20,
  "magicResist": 15,
  "range": 20,
  "sight": 143,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "magic",
    "scaling": {
      "apt": 1.1
    }
  },
  "attackStyle": "melee",
  "attackCost": 11,
  "initialAC": 11,
  "movement": 61.2,
  "inkCost": 400,
  "color": "#d89a65",
  "mass": 0.25,
  "description": "A squad of seven fast melee ninjas that can gain temporary magic penetration through an ability."
};
export default HERO_STATS;
