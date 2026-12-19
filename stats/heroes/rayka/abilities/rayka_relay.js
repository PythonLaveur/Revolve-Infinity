// Balance source of truth for Relay Flight.
export const ABILITY = {
  "id": "rayka_relay",
  "name": "Relay Flight",
  "troop": "rayka",
  "apCost": 200,
  "acCost": 0,
  "targeting": "unit",
  "targetTeam": "ally",
  "targetRange": 6000,
  "requireNoFocus": true,
  "teleportToTarget": true,
  "moveSpeedMultiplier": 1.5,
  "durationSeconds": 4,
  "description": "Only while Rayka has no focus: teleport to an ally anywhere on the map and increase both units’ movement speed by 50% for 4 seconds."
};
export default ABILITY;
