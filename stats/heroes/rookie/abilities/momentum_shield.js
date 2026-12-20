// Balance source of truth for Momentum Shield.
export const ABILITY = {
  "id": "momentum_shield",
  "name": "Momentum Shield",
  "troop": "rookie",
  "apCost": 200,
  "acCost": 0,
  "targeting": "direction",
  "precision": 1,
  "targetTeam": "ally",
  "range": 163.2,
  "hitMode": "first",
  "lineWidth": 28,
  "shieldScaling": {
    "atk": 1.5
  },
  "momentumShield": true,
  "momentumConversionRateBonus": 0.02,
  "momentumDamagePerUnit": 0.5,
  "momentumRadius": 54.4,
  "maxMomentumSpeedBonus": 0.5,
  "duration": 6,
  "description": "Shield the first ally within 6 arena tiles in a direction for 6 turn ends. The shield temporarily increases how much movement becomes directional momentum; when it breaks or expires, stored momentum is released as physical area damage."
};
export default ABILITY;
