# Adding a hero

This guide covers the complete local workflow from a gameplay draft to a playable hero with integrated artwork. Keep balance values in stat sheets, behavior in hero modules, and shared behavior in shared systems. A new hero should need catalog/registry wiring, not hero-specific branches in `core/` or `combat/`.

For image generation, follow [`agents/hero-art-generation/SKILL.md`](../agents/hero-art-generation/SKILL.md). Approved image files are staged in [`art-drop/`](../art-drop/README.md).

## 1. Draft gameplay and balance

The user creates a rough draft in `stats/heroes/<hero_id>/gameplay.md`, using the internal id as the folder name. The local project agent:

1. Reads [`agents/MASTER_SKILL.md`](../agents/MASTER_SKILL.md) and the existing hero/stat architecture.
2. Refines the draft into clear, player-facing descriptions of the passive and three abilities, including their triggers, targets, timing, duration, exceptions and interactions.
3. Creates `stats/heroes/<hero_id>/stats.js` for the hero's identity, deployment and baseline combat attributes, `stats/heroes/<hero_id>/passive.js` for passive-specific balance values, and one data sheet under `stats/heroes/<hero_id>/abilities/` per skill or temporary action. Keep skill-specific costs, ratios, durations, radii, targeting options and behavior flags in that skill's own sheet. Put every balance value and behavior-selecting type in these sheets, including explicit defaults. These sheets are the source of truth; do not make a second tunable copy in behavior code.
4. Keeps uncertain mechanics or balance assumptions visible for user review instead of inventing missing design decisions.

The gameplay file explains how the hero plays. Stat and ability sheets own exact balance values. Add lore or a visual brief beside the gameplay file when the user has supplied that material; do not fabricate it.

## 2. Review and push the gameplay package

Before image generation, the user reviews and pushes the gameplay file and stat sheets to the GitHub repository. The browser image conversation then reads this pushed version, so its gameplay and artistic references match the local project. If the files are not accessible from GitHub, the image assistant reports that and does not invent their contents.

## 3. Generate artwork in the browser conversation

Start a hero-specific image conversation and follow the art skill's context checklist: load its latest GitHub version, identify the hero id, read `stats/heroes/<hero_id>/gameplay.md`, and inspect relevant stat, ability, lore or visual files. The user can add a separate creative brief for each icon.

Generate the splash art first and wait for explicit approval. If the user supplies an older composite containing the splash, icons and text, use it as the visual starting point: clean it into a standalone splash, preserve the established design and make only requested changes. It becomes the canonical design reference after approval. Then generate the hero icon, passive icon and three skill icons as separate images. Generate only an explicitly requested asset when the user asks for one asset or a revision. The art assistant gives each approved image a recommended staging filename; it does not claim to save images to the repository. See the art skill for detailed composite-image handling.

The user downloads approved images and puts them in `art-drop/`. No manual sorting is needed there. Keep original names/grouping until local integration identifies their use.

## 4. Integrate approved assets locally

The local project agent inspects the contents of `art-drop/`, matches files to the approved asset list and hero id, and checks for existing assets before replacing anything. It then:

- Renames, converts or compresses files as needed.
- Moves files into the established `assets/` structure and updates the relevant asset registry or UI.
- Removes staged copies from `art-drop/` only after confirming the integrated assets are referenced.

Keep every hero's artwork together in `assets/heroes/<hero_id>/`. Use descriptive filenames for splash art, unit icons, ability/effect icons, props, summon portraits, and visual effects; avoid per-type subfolders because each hero has a small asset set. Put an image in `assets/heroes/shared/` only when multiple heroes use the same artwork. Update the shared registries (`icons.js`, `ability_icons.js`, `effect_icons.js`, `effect_sprites.js`, or `weapons.js`) to point to the owning hero folder; gameplay modules should consume those registries rather than hardcoding file paths. Keep the registry modules at the `assets/heroes/` root because they are shared code, not artwork.

## 5. Implement hero behavior

Keep numeric data separate from behavior:

- `stats/heroes/<hero_id>/index.js` exports the hero stat sheet, passive stat sheet and ability sheets. Do not retain nested `passive` or skill-specific configuration objects in `stats.js`.
- `stats/troops.js` adds the hero's stats to the troop catalog.
- `stats/abilities.js` includes its ability exports through the hero index.
- `heroes/<hero_id>/main.js` composes the hero behavior and exports the factory and id expected by `heroes/registry.js`.
- `heroes/<hero_id>/passive.js` contains passive hooks only. Create one `heroes/<hero_id>/abilities/<ability_id>.js` module for each of the hero's three abilities, then export all three by ability ID from `abilities/index.js`. Custom ability hooks live in their own module. A generic ability module exports its ID and uses the common data-driven resolver; it must not forward dummy hooks to `passive.js` or duplicate generic effects. Do not put ability-ID dispatch branches in `passive.js`; the shared dispatcher locates the ability module from the originating ability ID, even when another hero casts it.

Use the common damage, healing, effects, targeting, movement and history systems. Add a reusable generic option or hook before introducing a shared-code special case. Keep a genuinely unique mechanic in the owning hero module.

## 6. Verify and document

Update the hero gameplay page, catalogs and any shared rules affected by its mechanics. Add a focused regression test for behavior changes and run the relevant checks. Update this guide or other technical docs when the authoring workflow or asset architecture changes. The hero is ready when its stat data, behavior, art references and documentation agree.
