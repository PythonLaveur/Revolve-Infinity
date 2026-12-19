# Adding a jungle monster

Put balance data in `stats/monsters/<id>.js` and behavior in `jungle/minor_monsters/<id>.js`. Register a camp behavior in `jungle/minor_monsters/index.js`, or a roaming neutral behavior in the `JungleWanderers` behavior map; the stat catalogs are aggregated by `stats/monsters/index.js`.

Monster behavior should use the shared combat, target, damage, movement, and effect systems. Camp spawning, enrage state, and rewards belong to the generic jungle manager, while an individual monster module owns only its own behavior. Add its player-facing explanation to the gameplay reference under `stats/monsters/` and place its art in `assets/monsters/sprites/`. Roaming neutral creatures can use `jungle/minor_monsters/wanderers.js` for shared route, selection, zone, and entry-trigger behavior, with species-specific reactions in their own behavior files.
