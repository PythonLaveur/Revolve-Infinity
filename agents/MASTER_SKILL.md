# Re:creators Legends — project skill

Read this before changing the project. Keep changes local to the owning domain and preserve the rules below.

## Architecture and extension

- Keep heroes independent: stats and descriptions live under `stats/heroes/<id>/`; unique behavior lives under `heroes/<id>/`. Keep `stats.js` for the hero's baseline/deployment stats, `passive.js` for passive balance values, and one data file in `abilities/<ability_id>.js` for each skill's balance values. Do not nest passive or skill tuning objects in the base hero sheet. A stats index may compose these separate sources for runtime compatibility, but each value has one owning sheet. `heroes/<id>/passive.js` owns passive reactions only. Each ability has one individually importable behavior module in `heroes/<id>/abilities/<ability_id>.js`, and `main.js` composes the passive with those modules. Custom ability hooks live in that ability's own module; a generic data-driven ability exports its ID only and uses the shared resolver. Do not route ability-ID branches through the hero `passive.js` or add fake forwarding hooks. Resolve ability hooks from the ability's source ID, not the current caster's hero identity, so copied or stolen abilities retain their own behavior. Adding a hero should require catalog/registry wiring only, never new hero-specific branches in shared game code.
- Keep jungle species independent: one stat sheet per species under `stats/monsters/` and one behavior module under `jungle/minor_monsters/`. Camp orchestration must not absorb species-specific behavior. A monster should be reusable outside a camp where practical.
- Keep domains decoupled (`combat/`, `map/`, `core/`, `resources/`, `academy/`, `menu/`, `jungle/`). `core/` coordinates systems; `core/player/` owns player commands and HUD, while `core/movement/` owns automatic movement and pathfinding.
- Treat stat sheets and game constants as the single source of balance values. Do not copy tunable numbers into behavior, UI, or docs when they can be imported.
- Avoid magic numbers: any significant value likely to be tuned or edited belongs in a named stat sheet or constants module and should have one source of truth. Keep only incidental arithmetic or well-known formulas inline.

## Shared behavior and events

- Prefer shared implementations with small data-driven options. Do not create a special case when the existing generic system can express the behavior.
- For mechanics that explicitly scale by units hit or by the source of an event, use the shared effect weights in `combat/units/effect_weight.js`; minion classes live in stats, and ordinary damage remains unchanged unless the mechanic opts in.
- Route energy gain, hostile loss, and spending through `resources/energy.js`; do not mutate a unit's energy value directly. Global capacity, idle decay, economy reference, and feedback timings belong in global stats.
- Route damage, healing, mitigation, and effect application through their shared resolution paths. This preserves history/logging, visual feedback, and event hooks such as “when X happens, do Y.” Do not apply these directly to unit state from a feature module.
- Keep effect lifecycle, categories, stacking, duration, and presentation standardized. Put only genuinely unique reactions in the owning hero or monster module.
- Reuse common targeting, movement, collision, and pathfinding systems; add a configurable hook or policy before creating a parallel system.

## General engineering practices

- Keep modules and functions cohesive and small; use clear names and add abstractions only when they reduce real duplication or clarify an existing boundary.
- Validate data at system boundaries and report invalid states explicitly. Avoid partially applying an action before all required checks pass.
- Keep shared configuration immutable and avoid hidden global mutable state. Pass dependencies explicitly; make time and randomness injectable where deterministic behavior or tests matter.
- Handle failures at the owning boundary: preserve useful context in diagnostics, clean up temporary state, and never silently swallow an exception that changes game behavior.

## Changes and documentation

- Every gameplay or architecture change must update the relevant `rules/` or `docs/` page in the same change. Keep player rules in `rules/`, implementation guidance in `docs/`, and unit descriptions beside their stat sheets.
- Add or update a focused regression test for behavior changes. Run the relevant tests (`npm test` for the full suite) and report results.
- For new assets placed in `art-drop/`, identify their intended use, move them into the established `assets/` structure, update asset references, and remove them from `art-drop/` only after integration. Do not silently overwrite an existing asset; compare it or choose a distinct name.
