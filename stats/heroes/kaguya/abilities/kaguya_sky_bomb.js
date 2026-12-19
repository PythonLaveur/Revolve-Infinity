// Balance source of truth for Skyfall Bomb.
export const ABILITY = {
  "id": "kaguya_sky_bomb",
  "name": "Skyfall Bomb",
  "troop": "kaguya",
  "apCost": 700,
  "acCost": 0,
  "targeting": "area",
  "precision": 1,
  "delayedStrike": true,
  "structureDamageMultiplier": 0.35,
  "impactEffect": {
    "kind": "skyfall",
    "shakeSeconds": 2,
    "message": "Skyfall Bomb impacts!"
  },
  "delayTurns": 2,
  "damageType": "magic",
  "scaling": {
    "atk": 2.7
  },
  "radius": 80,
  "centerRadius": 40,
  "centerDamageMultiplier": 1.2,
  "knockbackScaling": {
    "atk": 0.2
  },
  "centerKnockbackMultiplier": 1.5,
  "description": "Choose a global-range area secretly. After 2 global turn ends, a bomb falls for heavy magical area damage and knockback; targets at the center take 20% more damage and 50% more knockback. The impact shakes the arena."
};
export default ABILITY;
