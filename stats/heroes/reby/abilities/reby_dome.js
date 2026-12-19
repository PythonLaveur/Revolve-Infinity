// Balance source of truth for Aegis Dome.
export const ABILITY = {
  "id": "reby_dome",
  "name": "Aegis Dome",
  "troop": "reby",
  "apCost": 400,
  "acCost": 0,
  "targeting": "self",
  "domeRadius": 160,
  "domeHealthScaling": {
    "hp": 1.2
  },
  "duration": 14,
  "description": "Create a dome around Reby for 14 global turn ends. It absorbs eligible ranged damage coming from outside the dome; its shield is based on 120% of Reby's effective HP."
};
export default ABILITY;
