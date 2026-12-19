// Balance source of truth for Smoke Grenade.
export const ABILITY = {
  "id": "smoke_grenade",
  "name": "Smoke Grenade",
  "troop": "hugo",
  "apCost": 200,
  "acCost": 0,
  "targeting": "area",
  "precision": 1,
  "castRange": 190.4,
  "radius": 100,
  "projectile": true,
  "damageType": "physical",
  "scaling": {
    "atk": 0.35
  },
  "rangeMultiplier": 0.5,
  "sightMultiplier": 0.5,
  "fieldEffects": [
    {
      "type": "attack-range",
      "multiplier": 0.5,
      "target": "enemy-troops"
    },
    {
      "type": "sight-range",
      "multiplier": 0.5,
      "target": "enemy-troops"
    }
  ],
  "fieldVisual": {
    "fill": "rgba(147, 157, 171, 0.23)",
    "stroke": "#c4cedaaa",
    "lineWidth": 3,
    "dash": [
      10,
      7
    ],
    "label": "SMOKE"
  },
  "duration": 8,
  "description": "Throw a smoke grenade up to 7 arena tiles away. It deals light physical damage scaling with ATK and leaves a field that halves enemy attack and sight ranges for 8 turn ends."
};
export default ABILITY;
