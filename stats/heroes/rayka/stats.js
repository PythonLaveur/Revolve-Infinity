// Balance source of truth for rayka.
export const HERO_STATS = {
  "id": "rayka",
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1,
  "aggro": 1,
  "preferredTargetTag": "units",
  "buildingDamageModifier": 1,
  "size": 2,
  "name": "Rayka",
  "icon": "Y",
  "resourceLabel": "Energy",
  "resourceDecayGraceTurns": 2,
  "energyDefenseMultiplier": 0.015,
  "hp": 162,
  "force": 22,
  "atk": 10,
  "apt": 29,
  "armor": 35,
  "magicResist": 25,
  "range": 95.2,
  "sight": 143,
  "movementType": "air",
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "magic",
    "scaling": {
      "apt": 0.31
    },
    "thunderstorm": true,
    "thunderstormRadius": 42,
    "thunderstormDuration": 2
  },
  "attackStyle": "ranged",
  "attackCost": 16,
  "initialAC": 8,
  "movement": 61.2,
  "inkCost": 800,
  "mass": 1.2,
  "color": "#a8e8ff",
  "description": "A flying mage whose basic attacks summon lingering magical thunderstorms."
};
export default HERO_STATS;
