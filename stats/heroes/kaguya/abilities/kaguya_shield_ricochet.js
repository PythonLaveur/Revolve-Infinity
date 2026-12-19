// Balance source of truth for Shield Ricochet.
export const ABILITY = {
  "id": "kaguya_shield_ricochet",
  "name": "Shield Ricochet",
  "troop": "kaguya",
  "apCost": 150,
  "acCost": 0,
  "targeting": "direction",
  "precision": 1,
  "targetTeam": "enemy",
  "range": 180,
  "lineWidth": 28,
  "hitMode": "first",
  "ricochetCount": 2,
  "ricochetRange": 70,
  "structureDamageMultiplier": 0.4,
  "allowEmptyTarget": true,
  "showRicochetPath": true,
  "scaling": {
    "atk": 0.85
  },
  "damageType": "physical",
  "bleedFraction": 0.5,
  "duration": 6,
  "description": "Throw Kaguya’s shield in a direction. It damages and bleeds the first enemy, then ricochets to up to two more; every enemy hit receives bleed. Bleed deals raw damage equal to 50% of damage dealt whenever the target spends AC, for 6 global turn ends."
};
export default ABILITY;
