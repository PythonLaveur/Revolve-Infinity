# Re:creators Legends

Re:creators Legends is a turn-based arena strategy game. Choose Draft or All Random from the start menu, manage separate hero and skill hands, and fight across the arena.

**Coding agents: read [`AGENTS.md`](AGENTS.md) and [`agents/MASTER_SKILL.md`](agents/MASTER_SKILL.md) before working in this repository.** New assets can be dropped into [`drop/`](drop/README.md) for the project agent to integrate.

## Play

Serve this folder over HTTP. With Node.js installed, run `npm start`; without it, run `py -m http.server 8000` and open `http://localhost:8000/`. `index.html` is the game entry point.

## Project guide

- `stats/` contains balance data and player-facing hero and monster descriptions.
- `assets/` contains arena, hero, monster, and dragon artwork.
- `heroes/` contains lazy-loaded hero behavior, with one module per passive and ability.
- `core/` coordinates the match; `core/player/` owns player commands and HUD, while `core/movement/` owns pathfinding and automatic movement.
- `jungle/`, `academy/`, `menu/`, and `resources/` contain those gameplay domains.
- `combat/` contains shared units, attacks, damage, abilities, effects, and history.
- `map/` contains arena state, terrain constraints, board geometry, and rendering.
- `docs/` contains development and architecture guidance; `rules/` contains gameplay rules.

See [technical architecture](docs/architecture.md), [runtime mechanics reference](docs/runtime-mechanics.md), [gameplay rules](rules/gameplay-reference.md), and [how to add a hero](docs/adding-a-hero.md).

For detailed systems, see [combat](rules/combat.md), [movement](rules/movement.md), [draft](rules/draft.md), [resources and Academy](rules/resources-and-academy.md), [jungle](rules/jungle.md), and [neutral dragons](rules/dragons.md). Run `npm test` for the automated regression suite.
