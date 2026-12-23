# Re:creators Wikia

The Wikia is opened from the start menu and presents five sections: Rules, Dev, Heroes, Academy, and Jungle. Markdown pages are fetched from the repository at runtime. Hero, ability, Academy, monster, and dragon values are imported from the same ES module stat sheets used by the game; the Wikia does not maintain a second numeric catalog.

## Content ownership

- `rules/*.md` contains shared gameplay rules. `rules/heroes/*.md` is reserved for hero-specific technical interactions that are too detailed for the player-facing page.
- `docs/*.md` contains development and architecture guidance.
- `stats/heroes/<id>/gameplay.md` describes a hero's identity, play pattern, passive, basic attack, and ability design. Numeric costs, ratios, ranges, durations, and balance values belong in the sibling stat and ability sheets; the Wikia renders them from those sheets.
- `academy/academy.js` and `academy/upgrades/*.js` define Academy progress and upgrades.
- `stats/monsters/*.js` and `stats/dragons/*.js` define jungle monster, wanderer, and dragon values. Shared jungle rules remain in `rules/jungle.md` and `rules/dragons.md`.

## Adding an entry

Register heroes and abilities through the existing stats catalogs; the Wikia reads those catalogs and loads the matching `gameplay.md` by hero ID. Add passive and skill icons through `assets/heroes/ability_icons.js`, and splash art through `assets/heroes/icons.js`. New Academy and jungle entries are included from their existing catalogs. Add new shared Rules or Dev Markdown pages to the relevant document list in `menu/wiki_panel.js` so the navigation can load them.

The current game stat sheets are JavaScript ES modules, not standalone JSON files. The Wikia imports these source objects directly and serializes their values for display, keeping game and documentation balance data in sync without duplicating it in Markdown.
