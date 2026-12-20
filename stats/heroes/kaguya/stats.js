// Balance source of truth for kaguya.
export const HERO_STATS = {
  "id": "kaguya",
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
  "name": "Kaguya",
  "icon": "K",
  "hp": 107,
  "force": 20,
  "atk": 14,
  "apt": 10,
  "armor": 45,
  "magicResist": 60,
  "range": 81.6,
  "sight": 143,
  "movementType": "air",
  "attackTypes": [
    "ground",
    "air"
  ],
  "targetPreference": "allies",
  "basicAttack": {
    "damageType": "physical",
    "scaling": {},
    "healScaling": {
      "apt": 0.7
    },
    "healTargets": 2
  },
  "attackStyle": "melee",
  "attackCost": 7,
  "initialAC": 10,
  "movement": 40.8,
  "inkCost": 800,
  "mass": 1.5,
  "color": "#e3ca70",
  "description": "A flying melee support who focuses allies and heals them with her basic attack."
};
export default HERO_STATS;
