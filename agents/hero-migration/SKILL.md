---
name: hero-migration
description: Transpose original Revolve8 board-game hero specifications into the current video game's hero gameplay drafts, preserving aligned stats and converting board distances and movement units.
---

# Revolve8 — Hero Migration from the Board Game

## Purpose and scope

Use this skill when the user asks to migrate, transpose, or adapt an original board-game hero sheet into a gameplay document under `stats/heroes/<hero_id>/gameplay.md`, especially when the source is a local Word document. The task is to preserve the hero design while expressing it clearly in the current arena game's terminology.

Unless the user asks for implementation, edit only the requested `gameplay.md`. Do not change stat sheets, behavior modules, registries, rules, README files, or other heroes. Do not silently turn a documentation migration into an implementation task.

Before work, read `agents/MASTER_SKILL.md`, the source document, the target hero's current gameplay page and relevant stat sheet. Read an existing target behavior or ability module only when needed to understand what is already represented. Treat user instructions about source-to-target identity and rework relationships as authoritative.

## Unit conversion

The original board game measures distance in centimetres. The video game's arena uses this fixed conversion:

| Source board-game measure | Video-game measure |
| --- | ---: |
| 1 cm | 14 arena units |
| 2 cm | 1 arena tile = 28 arena units |

Convert every linear distance by multiplying centimetres by **14**. This applies to attack and sight range, radius, width, reach, path or dash distance, tether distance, push distance, deployment distance and melee zone. Convert back by dividing arena units by 14. When useful for review, show both values, for example `8 cm (112 arena units, 4 tiles)`.

Movement speed (`MS`) is expressed in centimetres per **the unit's own turn**. Convert it to the runtime movement distance as `MS × 14` arena units per own turn. Player turns alternate, so a unit normally moves on its own turn once every two global turns; do not multiply its movement by two or treat the source speed as movement on every global turn. If documenting a duration, keep the source's turn semantics clear and distinguish a unit's own turn from a global turn end.

All non-distance stats are already aligned with the video game's scale. Preserve their source values; do not apply a Clash Royale ratio, centimetre conversion, or other normalization. This includes HP, Force, ATT, APT, armor, psychic resistance, action costs, percentages, and other non-distance attributes. Translate labels to the current vocabulary where the correspondence is direct (for example Force → Force, ATT → ATK, APT → APT, résistance psychique → résistance magique). If a source field has no clear current equivalent, retain its name and value as a source stat or explain the unresolved mapping in the gameplay draft. Never invent a conversion.

Use the game's actual combat terms throughout the migrated gameplay page: **dégâts psychiques** become **dégâts magiques**, and **résistance psychique** becomes **résistance magique**. For a melee unit, **zone de mêlée** or **ZM**, when it describes the unit's normal attack reach, becomes **portée d'attaque**. Convert that reach from centimetres to arena units like any other distance. Keep the term zone/radius when the source means an area of effect rather than the melee unit's attack reach.

## Reading the source sheet

Read the complete document body, including text in tables. Preserve the source's order and identify:

- hero name, class, subclass, size, type and update date when present;
- base attributes and action costs;
- basic attack, passive, each skill and any reactivation;
- targets, faction or movement-type restrictions, area shapes, distances, durations, damage/healing formulas, costs, conditions, interruption rules and edge cases;
- summons, persistent zones, marks, resources and named statuses.

Use the source as design evidence, not as permission to fill gaps with assumptions. Keep percentages, stat scaling, costs, target restrictions and timings intact unless a board-game-only rule cannot apply to the video game. If wording is ambiguous or a value's unit is not stated, preserve the original meaning as far as possible and mark the ambiguity briefly for the user's review.

## Adaptation to the video game

- Remove board-game procedures that have no matching video-game system, such as object/inventory ownership, equipping, drawing or spending an item. Do not create an item system in the gameplay draft.
- A passive or intrinsic hero mechanic is still part of the hero even if the source places it under an `Objets` heading. Keep it when it does not depend on equipping or owning a particular object. Do not discard it merely because of that heading. If a rule is genuinely item-dependent, omit the item procedure and retain it only as an unresolved design note when the hero effect cannot be separated safely.
- Translate tabletop targeting into the current arena model: self, ally/enemy unit, direction/line, point or area. Preserve who can be hit, how targets are selected, the hit order, and whether terrain or units block the action. Do not infer a projectile, automatic target or collision rule that the source does not specify.
- Preserve source mechanics such as movement through units, forced movement, channels, interruption, delayed resolution, repeated activation, carrying a unit, self-damage, and duration transitions. Make sequence and timing explicit in prose.
- Use the game's current terms for costs: AC for unit action cost, AP for player ability cost, and Ink for the hero's recreation/deployment cost. Preserve the source numbers when transcribing these costs.
- Keep mechanics that are explicitly stated even if they are unusual. Do not balance, simplify, or redesign them during transcription.
- The current project normally expects a basic attack, a passive and three active ability slots. If a source sheet has more or fewer active abilities, transcribe the whole design faithfully and flag the slot-count mismatch. Do not silently drop, merge, or invent an ability to fit the module layout.

## Reworks and hero identity

When a user says a current hero is a rework of another named source hero, use the named source sheet for the mechanics being migrated and the current repository hero as the destination. Keep the destination's canonical in-game name and internal ID. Do not add a separate source hero or rename the destination unless asked. Replace conflicting placeholder or prior kit text in the target gameplay page with the migrated kit; do not combine both kits into an accidental larger kit.

For example, when migrating Karen as a rework source for David Lisnard, write the resulting design under the David Lisnard gameplay page and retain David Lisnard's identity. Carry over Karen's specified mechanics and costs according to the user's rework instruction, not the unrelated historical David kit. The same rule applies to other explicitly named source-to-target mappings.

## Writing the gameplay draft

Write a readable Markdown gameplay page beside the target stat sheet. Usually include:

1. Canonical hero name, role and concise gameplay identity.
2. Basic attack, with exact target, damage or healing formula, area, range and AC cost.
3. Passive mechanics and resource behavior.
4. Each active skill in source order, with target type, converted distances, costs, timing, duration, scaling, and all conditions and exceptions.
5. A short migration note only where a board-game rule was omitted or a mapping remains unresolved.

State converted arena-unit values explicitly when they are needed to play or implement the design. Keep the original centimetre value beside them when it prevents confusion or helps compare against the source. Do not describe every source stat table as awaiting balance: non-distance stat values are already aligned. Avoid duplicating an entire balance sheet when the gameplay page can explain the mechanics and the stat sheet remains the numeric source of truth.

## Examples inspected for this workflow

The following source sheets illustrate the range of material to preserve and adapt:

- Hugo: [`Hugo.docx`](C:/Users/xiaji/OneDrive/Documents/Id%C3%A9es/Revolve8/H%C3%A9ros/Hugo.docx) has a base-attack-style ability, building conditions, area effects, an interception wall, and a passive in a section adjacent to the old object heading.
- Hime: [`Hime.docx`](C:/Users/xiaji/OneDrive/Documents/Id%C3%A9es/Revolve8/H%C3%A9ros/Hime.docx) has a multi-stage obsession status, target stacking, line attacks, a channel, and a summon described alongside the passive.
- Kassandra: [`Kassandra.docx`](C:/Users/xiaji/OneDrive/Documents/Id%C3%A9es/Revolve8/H%C3%A9ros/Kassandra.docx) has a multi-projectile arc, direction-specific counterattacks, energy interactions, and a reactivatable skill.
- La grande Fleur: [`La grande Fleur.docx`](C:/Users/xiaji/OneDrive/Documents/Id%C3%A9es/Revolve8/H%C3%A9ros/La%20grande%20Fleur.docx) has a channel, a directional projectile, control effects, and damage scaling from target HP and consumed energy.
- Karen: [`Karen.docx`](C:/Users/xiaji/OneDrive/Documents/Id%C3%A9es/Revolve8/H%C3%A9ros/Karen.docx) is the user-identified source design for a David Lisnard rework. Its counter stance, directional reactions, marked target, energy-enhanced actions and transformation demonstrate why source-to-target identity must be explicit.

These examples are references for migration technique. They do not authorize changes to those heroes during a different hero's migration.

## Completion check

Before finishing, confirm that:

- the requested target page is the only project file changed;
- all source mechanics and non-distance values are represented, except explicitly identified board-game-only item procedures;
- all distance values use the 14-units-per-centimetre conversion and movement is per the unit's own turn;
- costs, percentages, scaling, durations, target restrictions and edge cases remain intact;
- the canonical destination identity is used for any rework;
- the Markdown is legible and does not present unresolved assumptions as established rules.

Do not run gameplay tests for a documentation-only migration. Report any unresolved source ambiguity without changing other files to resolve it.
