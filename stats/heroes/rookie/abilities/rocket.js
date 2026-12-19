// Balance source of truth for Rocket.
export const ABILITY = {
  "id": "rocket",
  "name": "Rocket",
  "troop": "rookie",
  "apCost": 400,
  "acCost": 0,
  "targeting": "unit",
  "targetTeam": "enemy",
  "targetRange": 170,
  "projectile": true,
  "damageType": "physical",
  "scaling": {
    "atk": 1.5
  },
  "applyRookieMark": true,
  "knockbackScaling": {
    "atk": 3.6
  },
  "description": "Fire a homing rocket at one enemy troop. It deals 150% ATK as physical damage, applies a mark, and knocks the target back."
};
export default ABILITY;
