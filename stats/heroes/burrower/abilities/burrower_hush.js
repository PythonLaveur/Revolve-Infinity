// Balance source of truth for Dust Veil.
export const ABILITY = {
  "id": "burrower_hush",
  "name": "Dust Veil",
  "troop": "burrower",
  "apCost": 150,
  "acCost": 0,
  "targeting": "direction",
  "precision": 1,
  "targetTeam": "enemy",
  "arcAngle": 45,
  "range": 61.2,
  "scaling": {
    "hp": 0.1
  },
  "damageType": "magic",
  "silence": true,
  "duration": 4,
  "description": "Silence enemy troops in a 45-degree arc within 30% of standard turret range and deal a small amount of magical damage."
};
export default ABILITY;
