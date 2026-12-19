# Adding a hero

Keep balance data separate from behavior. A hero should plug into the shared combat, movement, deployment, and effect systems without adding an id-specific branch to `core/game.js` or `combat/`.

## 1. Add the stat sheets

Create `stats/heroes/<id>/stats.js` for core attributes and `stats/heroes/<id>/abilities/<ability-id>.js` for each ability's data. Export those sheets from the hero's `index.js`. Include all defaults explicitly, declare `attackStyle`, and keep ids consistent with the card catalog. Add the hero to `stats/troops.js` and its abilities to `stats/abilities.js`.

Put the player-facing overview and ability descriptions in `stats/heroes/<id>/gameplay.md`.

## 2. Add behavior modules

Create `heroes/<id>/main.js`, `passive.js`, and one file under `abilities/` for every ability. The main module composes those exports. Use generic hooks for common combat events; keep an ability's unique targeting, cast, or hit behavior in that ability's file. Put passive behavior in `passive.js` and ability behavior in its matching ability module.

`heroes/registry.js` lazy-loads the composition root by hero id. Do not import every hero behavior from the game coordinator.

## 3. Use shared systems

Use the common damage and healing transaction, shared target selection, `core/movement/`, and `unit.addEffect()` for standard timed effects. For a standard effect, use the common catalog. For a named effect with standard behavior, add metadata and let hero hooks handle its special interactions. Keep wholly custom behavior inside the hero or ability module that owns it.

## 4. Update docs and catalogs

Update `stats/troops.js`, `stats/abilities.js`, the hero's gameplay description, and any shared rules affected by the new mechanic. Keep technical authoring guidance in `docs/` and gameplay rules in `rules/`.
