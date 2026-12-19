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
  "momentumDamagePerUnit": 0.5,
  "momentumRadius": 54.4,
  "maxMomentumSpeedBonus": 0.5,
  "maxMomentumSpeedDistance": 272,
  "duration": 6,
  "description": "Shield the first ally within 6 arena tiles in a direction for 6 turn ends. Its movement builds directional momentum and speed; when the shield breaks or expires, momentum deals physical area damage."
};
export default ABILITY;
