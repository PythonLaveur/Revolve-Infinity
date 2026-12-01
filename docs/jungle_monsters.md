# Jungle camps and neutral monsters

## Shared rules

- Eight camps spawn when the battle starts. Each camp randomly selects one of the nine minor-monster archetypes; camps do not have a fixed species, and choose again on respawn.
- Camps sit along the two long arena walls (top and bottom), spread across the arena's length rather than clustered at either end. Their centers are 70 units from those walls. A camp's detection and movement boundary has a 170-unit radius, shared as sight range by all of its monsters; its visible camp art has a 70-unit radius.
- Neutral monsters are not targets for arena turrets. Either team can attack them, and ordinary troop targeting only considers them while that team's Hunting Strategy is above zero. A player can still explicitly select and attack one.
- Each monster has one health bar shared between both teams. The neutral dragon is separate and keeps its two team-specific health bars.
- Calm monsters choose random destinations within 50% of their camp range each turn and regenerate health. Damaging any monster enrages the entire camp for four turns. The camp attacks enemies in its area at the end of that enemy team's turn and does not chase or attack beyond the camp boundary; it remains enraged for the full duration even if the attacker is outside the area. When the timer expires, it calms down and resumes random roaming. The roaming radius fraction is configured in `GAME_PARAMS.jungle.randomMovementRadiusFraction`.
- When every monster in a camp is defeated, that camp respawns after 20 turns with a newly selected archetype. Extra Unsent Letters are part of the same encounter and do not delay camp rewards or create extra rewards.
- Ground units obey the arena's water and bridge collision rules; flying monsters use the air movement rules.

## Initial balance

Each archetype's full group is budgeted as one level-9, 2-elixir Clash Royale troop package. Its provisional 372 reference HP is converted to 74.4 game effective HP by dividing by five, then increased by 25% to 93 effective HP per group. Each member's raw `hp` is written explicitly in its stat sheet and accounts for that monster's defenses using the project's effective-HP formula. This reference is an initial balance anchor; attack damage, attack cadence, defenses, and rewards are archetype-specific tuning values.

The single source of truth for the dragon and minor-monster stats is `data/jungle/monsters/`. Every monster has a data file there. Runtime behaviors live in the matching file under `engine/jungle/monsters/`.

## Monster roster

Each entry shows the camp's group size, combat mechanic, and kill reward. This stacked layout stays readable on narrow screens without making the reader scroll a wide table.

### Monument of Patience · 1 unit

- **Combat:** Immobile building with long-range magic attacks that slow movement.
- **Reward:** 100 team XP and 100 Ink. The killer's basic attacks slow their targets.

### Unsent Letters · 6 units

- **Combat:** Fragile flying ranged attackers. Every ten camp attacks create a bonus letter that gives no reward.
- **Reward:** 65 Ink for each original letter killed.

### Carapace-07 · 1 unit

- **Combat:** Armored flying ranged attacker with splash damage.
- **Reward:** 200 team XP and 100 AP. The killer gains 15% area radius.

### The Borrower · 1 unit

- **Combat:** High magic resistance and lifesteal.
- **Reward:** 100 team XP, 50 Ink, and 50 AP. The killer immediately takes 80% of incoming HP damage; the remaining 20% is dealt to them evenly over six turns.

### The Four Exceptions · 4 units

- **Combat:** Independent melee attackers whose attacks deal true damage.
- **Reward:** 50 team XP and 25 AP per unit. Each kill adds a stack to the killer. On the killer's death, each stack deals true damage equal to 3% of their maximum HP in a 56-unit radius.

### The Redacted · 1 unit

- **Combat:** Fast melee attacker with flat armor penetration. The first time it falls below half health, it briefly becomes untargetable.
- **Reward:** 200 team XP. The killer gains flat armor and magic penetration.

### The Fading Argument · 1 unit

- **Combat:** Long-range physical splash attacker. Each attack reduces its damage by 15%, down to 25% of its starting damage; the penalty resets when the camp calms.
- **Reward:** 400 team XP.

### The Distance Between Us · 2 units

- **Combat:** Two flying ranged attackers. Each takes less damage while close to its partner; the partner dies when either one dies.
- **Reward:** 200 team XP. The killer gains armor and magic resistance.

### The Inventory of Nothing · 1 unit

- **Combat:** Ranged attacker that stores 25% of AP spent by nearby champions, up to 300 AP, then spends the reserve on a stronger attack.
- **Reward:** 100 team XP and 100 Ink. Killing it returns stored AP to the killer, up to their AP cap.

## Implementation map

- `data/jungle/monsters/`: stat sheets and registry for the dragon and all minor monsters.
- `engine/jungle/system.js`: initializes camps, exposes target lookup, and ticks jungle encounters.
- `engine/jungle/camp.js`: camp lifecycle, monster spawning, aggro, combat, and respawn.
- `engine/jungle/spawn.js`: spaces camps along the top and bottom walls using the arena dimensions and jungle wall inset.
- `engine/jungle/rewards.js`: grants shared resources and killer effects.
- `engine/jungle/monsters/`: one behavior module per monster, including the neutral dragon module.
- `rendering/renderer.js`: draws camp art, monster sprites, health bars, and encounter-specific indicators.

To add a monster, add its stat sheet to `data/jungle/monsters/`, register it in that folder's `index.js`, add its behavior module under `engine/jungle/monsters/`, and register the behavior. The camp system and renderer read the registry; no hero-specific branches need to be added to `game.js`.
