# Asset intake folder

Place approved generated or supplied assets here, either as individual files or as a folder containing a batch. Keep original filenames and grouping when possible; the project agent identifies their uses and handles final sorting.

When integrating a drop, the project agent should:

1. Inspect the files and determine their roles and intended in-game use from the hero id, approved artwork list, and gameplay/stat sheets.
2. Move them into the established `assets/` subfolders, preserving useful grouping and avoiding overwrites.
3. Update code or asset manifests to use the integrated files, and add brief documentation if the asset changes gameplay or presentation rules.
4. Remove the supplied files from `art-drop/` only after confirming the game references their integrated locations.

This folder is an intake area, not a runtime asset directory. Files left here are not loaded by the game. For hero art, follow [`agents/hero-art-generation/SKILL.md`](../agents/hero-art-generation/SKILL.md) and [`docs/adding-a-hero.md`](../docs/adding-a-hero.md).
