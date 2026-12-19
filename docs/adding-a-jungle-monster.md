# Adding a jungle monster

Put balance data in `stats/monsters/<id>.js` and behavior in `jungle/minor_monsters/<id>.js`. Register the behavior in `jungle/minor_monsters/index.js`; the stat catalog is aggregated by `stats/monsters/index.js`.

Monster behavior should use the shared combat, target, damage, movement, and effect systems. Camp spawning, enrage state, and rewards belong to the generic jungle manager, while an individual monster module owns only its own behavior. Add its player-facing explanation to the gameplay reference under `stats/monsters/` and place its art in `assets/monsters/sprites/`.
