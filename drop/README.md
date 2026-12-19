# Asset drop folder

Drop new assets here, either as individual files or as a folder containing a batch. Keep original filenames and folder grouping when possible; no manual sorting is needed.

When integrating a drop, the project agent should:

1. Inspect the files and determine their roles and intended in-game use.
2. Move them into the established `assets/` subfolders, preserving useful grouping and avoiding overwrites.
3. Update code or asset manifests to use the integrated files, and add brief documentation if the asset changes gameplay or presentation rules.
4. Remove the supplied files from `drop/` only after confirming the game references their integrated locations.

This folder is an intake area, not a runtime asset directory. Files left here are not loaded by the game.
