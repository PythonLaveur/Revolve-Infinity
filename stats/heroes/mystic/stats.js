// Balance source of truth for mystic.
export const HERO_STATS = {
  "id": "mystic",
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1,
  "aggro": 1,
  "preferredTargetTag": "any",
  "buildingDamageModifier": 1,
  "size": 1,
  "name": "Mystic",
  "icon": "M",
  "hp": 126,
  "force": 12,
  "atk": 40,
  "apt": 40,
  "armor": 30,
  "magicResist": 50,
  "range": 130,
  "sight": 143,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "magic",
    "scaling": {
      "atk": 0.4
    }
  },
  "attackStyle": "ranged",
  "attackCost": 8,
  "initialAC": 10,
  "movement": 32,
  "inkCost": 1000,
  "mass": 1,
  "color": "#9476bd",
  "placeholder": true,
  "description": "Placeholder hero with generic abilities."
};
export default HERO_STATS;
