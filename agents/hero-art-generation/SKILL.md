---
name: hero-art-generation
description: Generate, revise and prepare hero splash arts, portraits, ability icons and additional visual assets for Revolve8 using the current hero gameplay definitions.
---

# Revolve8 — Hero Art Generation

## 1. Purpose

This skill defines the artistic workflow for generating hero assets for Revolve8, a strategy-oriented MOBA.

The objective is to create distinctive, high-quality visual identities that communicate each hero's gameplay, lore, personality and thematic inspirations while maintaining a consistent overall production quality.

Use the native image generation capabilities available in the current environment.

## 2. Source of truth

The current Revolve8 GitHub repository is the authoritative source for hero gameplay, lore and project art rules. Treat the local copy of this skill as a convenience only; use the latest repository version for each new hero conversation.

At the start of every conversation about a hero, before generating anything:

1. Read the latest `agents/hero-art-generation/SKILL.md` from the repository.
2. Identify the internal hero id from the user request and repository files.
3. Read `stats/heroes/<hero_id>/gameplay.md`.
4. Read the hero's relevant stat and ability sheets, lore or visual notes as needed.

For example, Rookie's player-facing gameplay definition is:

`stats/heroes/rookie/gameplay.md`

Use the gameplay file for the hero's actual mechanics and the stat/ability sheets to clarify names, effects and numbers. Re-read the affected repository files when the user asks for an update based on changed gameplay or art direction.

Extract the following information:

- Hero name and identity.
- Lore and personality.
- Gameplay role and archetype.
- Core gameplay mechanics.
- Basic attacks and weapons.
- Passive ability.
- Skill 1.
- Skill 2.
- Skill 3.
- Summons and special effects.
- Visual and gameplay inspirations.
- Existing artistic constraints.

Do not duplicate gameplay definitions within this skill.

The user may provide additional art direction for each image. Apply it alongside repository facts. If GitHub or a required file cannot be accessed, say what was unavailable and do not invent its contents or proceed as if it had been read.

Explicit artistic instructions provided by the user take precedence over artistic defaults defined in this skill.

## 3. Default asset manifest

Each hero normally requires six distinct visual assets.

| Asset        | Purpose                         | Aspect ratio | Suggested filename      |
| ------------ | ------------------------------- | ------------ | ----------------------- |
| Splash art   | Hero presentation               | 16:9         | `<hero_id>_splash.png`  |
| Hero icon    | Minimap and hero identification | 1:1          | `<hero_id>_icon.png`    |
| Passive icon | Passive ability                 | 1:1          | `<hero_id>_passive.png` |
| Skill 1 icon | First active ability            | 1:1          | `<hero_id>_skill1.png`  |
| Skill 2 icon | Second active ability           | 1:1          | `<hero_id>_skill2.png`  |
| Skill 3 icon | Third active ability            | 1:1          | `<hero_id>_skill3.png`  |

Additional icons may be required for:

- Summoned units.
- Special status effects.
- Marks and curses.
- Alternative ability forms.
- Secondary activations.
- Unique hero resources.
- Persistent gameplay objects.

Generate additional assets only when explicitly requested or when the hero's gameplay definition clearly requires a distinct visual representation.

Do not generate gameplay sprites, animations, loading screens or unrelated assets by default.

## 4. General art direction

Revolve8 uses premium cinematic MOBA illustrations combining detailed painterly rendering, expressive anime-inspired character design and strong environmental storytelling.

General principles:

- Strong and recognizable silhouettes.
- Distinctive character identities.
- High-quality cinematic lighting.
- Detailed but visually coherent compositions.
- Natural and expressive poses.
- Dynamic action when appropriate.
- Readable visual representation of gameplay mechanics.
- Original interpretations of existing cultural references.
- Carefully selected hero-specific color palettes.
- Meaningful environmental storytelling.

Avoid excessive visual clutter, unnecessary particles, generic fantasy costumes and extreme camera distortion.

Do not systematically use purple magic, golden energy, floating debris or identical dramatic compositions across heroes.

The rendering quality should remain consistent, but the artistic atmosphere must adapt to each hero.

## 5. Hero independence

Every hero is an independent artistic subject.

Never transfer another hero's:

- Lore.
- Weapons.
- Faction.
- Political symbols.
- Background.
- Costume.
- Magical effects.
- Supporting characters.
- Color palette.

Previous heroes may serve as references for rendering quality, but not as sources of character-specific content.

Each hero must possess a recognizable visual identity even when viewed independently from the rest of the roster.

## 6. Handling inspirations

Hero definitions may reference existing video games, anime, films, literature, historical figures or contemporary public figures.

Distinguish between gameplay inspiration and visual inspiration.

A gameplay reference does not automatically imply that the hero should resemble the referenced character.

Translate inspirations into original visual design elements, such as:

- Silhouette.
- Weapon design.
- Combat posture.
- Clothing.
- Personality.
- Color composition.
- Environmental atmosphere.
- Symbolic elements.

Avoid excessively literal reproductions of existing fictional character designs.

Preserve recognizable features when the hero is intentionally based on a real person, while adapting their appearance to the fictional Revolve8 universe.

Political, philosophical and social themes should preferably be communicated through environmental storytelling and visual symbolism rather than excessive explicit slogans.

## 7. Splash art

The splash art establishes the canonical visual identity of the hero.

### Composition

- Landscape 16:9 format.
- Premium cinematic MOBA illustration.
- Strong visual hierarchy.
- Hero clearly identifiable as the main subject.
- Natural perspective unless a dramatic angle is justified.
- Background consistent with the hero's lore.
- No interface, text, watermarks or ability icon overlays.

### Starting from an existing composite image

The user may provide an earlier generated image that combines the splash art, ability icons and text in one layout. Treat that image as the starting visual reference, not as a request to redesign the hero from scratch.

- Preserve the recognizable approved design: face, hair, silhouette, costume, palette, weapons, pose and atmosphere, except for changes the user explicitly requests.
- Rebuild the splash as one clean standalone 16:9 image. Remove all text, labels, icon insets, UI panels, borders and collage seams; do not leave partial remnants.
- Repair visible image defects and apply only the requested design changes. Keep the existing composition where it works; adjust framing only as needed to produce a complete, readable splash.
- The inset icons can inform the ability concepts, but they are references only. Recreate approved icons later as separate square images; do not crop the composite into final icons or return another combined sheet.
- Use image editing with the supplied image as the visual reference. If the source does not clearly establish a gameplay or lore detail, do not invent it to fill gaps.

The cleaned splash becomes canonical only after the user approves it. Until then, preserve the supplied image as the current design reference.

### Gameplay representation

Whenever possible, visually communicate the hero's core gameplay mechanic.

Examples:

- A melee diver performing a sweeping attack.
- A marksman using their signature weapon.
- A summoner interacting with their summoned units.
- A support protecting or empowering allies.
- A defensive building hero operating from their structure.
- A mage manipulating their signature magical phenomenon.

Do not attempt to illustrate every ability simultaneously if doing so harms the composition.

Prioritize the core mechanic and the most distinctive visual elements.

For multi-unit heroes, respect the number of units defined in the gameplay file and communicate their collective identity.

## 8. Hero icon

The hero icon is primarily used for minimap identification and other compact gameplay interfaces.

Generate it after the splash art has been approved.

Requirements:

- Square 1:1 composition.
- Close-up of the hero's face, head or most recognizable feature.
- Faithful to the approved splash art.
- Same hairstyle, facial features, costume details and color identity.
- Strong contrast.
- Clear silhouette.
- Simple or subdued background.
- Readable at very small display sizes.
- No text, letters, borders or interface elements.

For non-humanoid heroes, use the most recognizable anatomical or mechanical feature.

For multi-unit heroes, use a representative member or a recognizable collective emblem when more appropriate.

Do not simply crop a wide splash art if the resulting portrait is visually unclear.

## 9. Ability icons

Generate one distinct icon for each of the four standard abilities:

- Passive.
- Skill 1.
- Skill 2.
- Skill 3.

Each icon must represent the actual gameplay effect described in the hero's current gameplay definition.

### Visual requirements

- Square 1:1 format.
- One dominant visual concept.
- Strong contrast and readable shapes.
- Consistent artistic rendering within the hero's ability set.
- Limited background complexity.
- No text, ability letters, numbers, cooldown indicators or UI frames.
- Recognizable at small display sizes.

### Gameplay readability

The icon should communicate the ability's primary function rather than merely showing the hero performing an action.

For example:

- Shield: a recognizable protective barrier.
- Knock-up: a strong upward movement.
- Area attack: a clear circular or directional impact.
- Healing: restorative energy or another hero-specific healing symbol.
- Immobilization: chains, roots or another appropriate restraining mechanism.
- Summoning: the summoned entity or its manifestation.
- Resource manipulation: a visual representation of the affected resource.

These are conceptual examples, not mandatory universal symbols.

Adapt the visual language to the hero's theme.

### Distinction between abilities

Icons belonging to the same hero must be visually related but immediately distinguishable.

Vary:

- Dominant shapes.
- Direction of movement.
- Composition.
- Focal points.
- Color accents.
- Represented objects.

Do not create four nearly identical icons differentiated only by color.

## 10. Additional assets

When the gameplay definition requires additional icons, determine their purpose before generating them.

Examples include summon portraits, debuff icons, transformation states and persistent effects.

Summon icons must remain visually consistent with the summon design established in the splash art or other approved references.

Status effect icons must prioritize gameplay readability over decorative detail.

Additional assets must not replace the six standard assets unless the user explicitly requests an exception.

## 11. Generation workflow

Follow this handoff with the local project workflow:

### Stage A — Gameplay draft and stats

The user may first place a rough gameplay draft at `stats/heroes/<hero_id>/gameplay.md`. The local project agent refines it into clear player-facing mechanics and creates or updates the hero's stat and ability sheets as described in [`docs/adding-a-hero.md`](../../docs/adding-a-hero.md). It must resolve unclear mechanics with the user rather than inventing them.

The user reviews, commits and pushes the gameplay and stats before starting image generation. This ensures this conversation can read the same version from GitHub.

### Stage B — Load the pushed repository version

At the start of the browser image conversation, read the latest skill and hero files from GitHub using the context procedure in Section 2. Confirm the hero id and identify the splash, hero icon, passive icon and three skill icons. The user can then give specific direction for each icon. Keep those directions with the conversation and re-read relevant GitHub files if their gameplay changes.

### Stage C — Splash art

Generate only the splash art first. Iterate according to user feedback and wait for explicit approval before generating any other asset. The approved splash art becomes the canonical visual reference for the hero.

### Stage D — Separate icons

After splash approval, generate the hero icon, passive icon and each skill icon as separate images. Follow the user's per-icon direction while checking each icon against the corresponding gameplay effect and the canonical splash design. Wait for requested review between assets when the user asks for it. Never bundle the icons into a sprite sheet unless asked.

### Stage E — Export and local integration

For every approved image, state the recommended staging filename from Section 13. The user downloads the images manually and places them in the repository's `art-drop/` folder. This browser-side art conversation does not move or claim to install files.

The local project agent then inspects `art-drop/`, identifies each approved image, and integrates it into the asset locations used by the current game. It handles final naming, conversion and compression, updates runtime asset references, and implements the hero's behavior modules. Follow the repository architecture in [`docs/adding-a-hero.md`](../../docs/adding-a-hero.md); do not assume splash/icon paths that the runtime does not yet support.

## 12. Revision rules

When revising an existing image:

- Use the latest relevant image as the visual reference.
- Preserve all approved character design elements.
- Modify only the requested aspects.
- Maintain the hero's established identity.
- Preserve the required aspect ratio.
- Avoid introducing unrelated objects or references.

Do not regenerate the entire asset set when only one asset requires modification.

If the user requests a change to the canonical character design, apply that change consistently to subsequent assets.

## 13. Export conventions

The staging directory is:

`art-drop/`

Use the internal hero ID, not the localized display name, for filenames.

Suggested naming convention:

- `<hero_id>_splash.png`
- `<hero_id>_icon.png`
- `<hero_id>_passive.png`
- `<hero_id>_skill1.png`
- `<hero_id>_skill2.png`
- `<hero_id>_skill3.png`
- `<hero_id>_summon_<summon_id>.png`
- `<hero_id>_effect_<effect_id>.png`

These are staging filenames. The final asset paths, formats and naming conventions are determined by the existing game architecture and the integration workflow. The user manually downloads approved images into `art-drop/`; this art-generation workflow must not claim to have written files into the repository.

Never silently overwrite an approved asset.

Do not treat unapproved generations as final assets.

## 14. Interaction principles

One conversation should normally correspond to one hero.

Keep track of approved designs and corrections within that conversation.

Do not repeatedly ask for information already available in the hero's gameplay definition.

When the user requests a specific asset, generate that asset rather than automatically generating the entire manifest.

When the user requests a complete hero asset set, follow the staged production workflow.

Keep explanations concise. Prioritize image generation and actionable artistic revisions.
