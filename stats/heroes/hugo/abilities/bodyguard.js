// Balance source of truth for Bodyguard.
export const ABILITY = {
  "id": "bodyguard",
  "name": "Bodyguard",
  "troop": "hugo",
  "apCost": 400,
  "acCost": 0,
  "targeting": "unit",
  "targetTeam": "ally",
  "targetRange": 120,
  "duration": 8,
  "hugoWall": true,
  "wallWidth": 163.2,
  "wallDamageReductionForce": 168.4,
  "wallTowerDamageReductionForce": 168.2,
  "selfMoveSpeedMultiplier": 0.7,
  "description": "Select a nearby ally. For 8 turn ends Hugo moves 30% slower and raises a 6-tile wall. Ranged attacks blocked by it are reduced by 40% of Hugo’s Force (20% for arena towers) and redirected to him; direct damage to Hugo is reduced the same way. Small ranged hits grant him 5 energy and the selected ally 5 AC (1 AC if the attacker is a summoned minion)."
};
export default ABILITY;
