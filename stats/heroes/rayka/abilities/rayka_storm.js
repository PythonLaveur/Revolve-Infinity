// Balance source of truth for Lightning Storm.
export const ABILITY = {
  "id": "rayka_storm",
  "name": "Lightning Storm",
  "troop": "rayka",
  "apCost": 400,
  "acCost": 0,
  "targeting": "self",
  "duration": 10,
  "raykaStormEmpower": true,
  "energyDamageAndRadiusPerStack": 0.01,
  "requiresEnergy": true,
  "damagePerTurnScaling": {
    "apt": 0.31
  },
  "damageType": "magic",
  "description": "Consume all energy. For 10 turn ends, thunderstorms last 4 turns and gain radius and damage equal to 1% per energy consumed. Enemies in storms cannot receive manual movement commands; storms that hit buildings create another storm there."
};
export default ABILITY;
