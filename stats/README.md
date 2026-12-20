# Balance data

This folder is the source of truth for game numbers and player-facing unit descriptions. `constants/` holds match-wide values; `maps/` holds map-specific geometry and rules. `heroes/`, `monsters/`, `dragons/`, and `turrets.js` hold their respective sheets.

Runtime catalogs in this folder aggregate the sheets for the game. Update the source sheet first, then update the relevant catalog when adding a new unit or ability.

Every playable hero, summoned troop template and jungle creature sheet explicitly declares `momentumConversionRate`, `momentumMaximum` and `momentumDecayRate`, including default-valued fields. New troop sheets must include them; summoned units inherit them from their source template.

For code-level ordering and rules that are not visible from one stat sheet, see [`docs/runtime-mechanics.md`](../docs/runtime-mechanics.md). Player-facing shared rules are indexed in [`rules/gameplay-reference.md`](../rules/gameplay-reference.md).
