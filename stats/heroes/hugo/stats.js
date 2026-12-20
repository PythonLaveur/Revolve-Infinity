// Balance source of truth for hugo.
export const HERO_STATS = {
  "id": "hugo",
  "momentumConversionRate": 0,
  "momentumMaximum": 5,
  "momentumDecayRate": 0.1,
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1.5,
  "aggro": 1,
  "preferredTargetTag": "building",
  "buildingDamageModifier": 2,
  "size": 2,
  "name": "Hugo",
  "icon": "H",
  "resourceLabel": "Energy",
  "usesEnergy": true,
  "resourceThreshold": 50,
  "hp": 220,
  "force": 60,
  "atk": 20,
  "apt": 10,
  "armor": 45,
  "magicResist": 45,
  "range": 40,
  "sight": 204,
  "attackTypes": [
    "ground"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {
      "atk": 1.5
    }
  },
  "attackStyle": "melee",
  "attackCost": 15,
  "initialAC": 15,
  "movement": 43,
  "inkCost": 1000,
  "mass": 4,
  "color": "#e1a35b",
  "description": "A slow building hunter who turns lost health and attacks into energy, then creates empowering grass."
};
export default HERO_STATS;
