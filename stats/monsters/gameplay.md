# Neutral Jungle Encounters

## Shared camp rules

When a mechanic explicitly scales by unit count, the camp species' `minionSize` determines its contribution: most jungle monsters are large minions (0.4), while Notification Letters and the Four Idealizations are small minions (0.2). These weights do not alter their combat stats.

- Eight camps spawn at the start of battle. Each independently chooses one of the nine encounters below, and chooses again when it respawns.
- Camp locations, wall spacing, detection radius (170), visible camp radius (70), enrage, random movement, and respawn delay are configured under `stats/maps/`.
- Attacking any original member enrages the entire camp. Calm camps roam and regenerate health; enraged camps target units in their camp area and act at the end of the relevant team turn.
- Bonus Thousand Notifications letters are temporary members of the encounter: they can attack and be attacked, but do not grant rewards and do not hold up the camp clear or respawn.
- Team XP, Ink, and AP rewards go to the killer's team. AP is credited once to the shared team pool and respects its cap. Personal virtues apply to the unit that dealt the killing blow.
- Each stat sheet is the source of truth in this folder. Its matching behavior module lives in `jungle/minor_monsters/`. Minor-monster sprites and camp art are grouped under `assets/monsters/sprites/` and `assets/monsters/camps/`; dragon sprites live in `assets/dragons/sprites/`.
- The neutral dragon has its own sheets in `stats/dragons/` and behavior in `jungle/dragons/`.

## Encounters

### Wandering Amnesty · Sanctuary of Forgiveness

A small, peaceful flying bell creature that follows its route and never flees when attacked. Its route uses up to two anchors per team: the most centerward living turret in each lane, then the most centerward remaining living tower on that team to fill missing anchors, including the king tower. A team with at least two living towers contributes two corners, so the route remains a quadrilateral while both teams have two or more towers; a side with only its king leaves a triangle, and only the two kings use the king-axis/bridge-width ellipse. Its speed is its movement stat as a distance per turn; the angle covered on the ellipse is recalculated from the current phase and ellipse dimensions to match that distance. Selecting it reveals the route. If pushed away or if turret destruction changes its route, it projects to the nearest point on the new ellipse and targets one movement distance ahead on a later movement turn, without teleporting to the track or stopping its turn. It has 344.6 HP (level-9 Bowler HP divided by five), 10 armor, and 10 magic resistance. Its killer's team creates a 3-arena-tile-radius, 20-turn sanctuary: each allied unit triggers its entry effect once, producing a brief blue-white pulse around it, reducing current control durations by two turns and removing controls with two or fewer turns left. Enemies in the area lose 20 flat armor penetration and 18 flat magic penetration, which can become negative.

### Wandering Catharsis · Festival of Liberation

A small, peaceful flying theatrical-mask creature with a golden hammer. It follows the same route and never flees when attacked. It has the same HP and low resistances as Wandering Amnesty. Its killer's team creates a 3-arena-tile-radius, 20-turn festival. Each allied unit triggers one animated, 2-tile-radius explosion per zone on first entry, dealing true damage equal to 4% of that unit's share of its squad's deployment Ink cost. Enemies inside lose 15% armor and magic resistance. Summons inherit their owner's deployment cost if they have no independent cost. Each fairy respawns 20 turns after its own death at the opposite point on its unchanged route, or at the farthest point on its current route if turret destruction changed the route.

### Eternal Waiting · A New Start

One immobile building with high health, long-range magic attacks, and hits that refresh a two-turn reduction to target movement and AC generation. Clear reward: 100 team XP and 100 Ink. A New Start is queued for the same hero who got the kill: its next deployment gets 30% more movement speed for six turns. Deploying a different hero does not consume the reward; if the next deployment creates a squad, every member receives the buff.

### Thousand Notifications · Peace of Mind

Six fragile flying ranged units. Every ten collective camp attacks spawn one bonus letter. Each original letter grants 30 Ink and gives its killer 5 tenacity; bonus letters grant nothing. Original-member rewards are granted once per original letter.

### Fortified Heart · Open Heart

One armored flying attacker alternating physical splash attacks and magical energy pulses. Clear reward: 200 team XP and 100 AP. Its killer gains 15% ability area radius.

### The Insatiable · Selflessness

One high-magic-resistance unit with lifesteal. Clear reward: 100 team XP, 50 Ink, and 50 AP. The killer gains a passive: when they die, living allied heroes within 56 units heal for 10% of the holder's maximum health.

### The Four Idealizations · Authenticity

Four independent fragile melee units whose basic attacks deal true damage. Each kill grants 50 team XP, 25 AP, and one permanent Authenticity stack to the killer: +2% ATT, +2% APT, and +4% Force. The bonuses add together across stacks, up to four stacks. See [the full jungle rules](../../rules/jungle.md).

### The Unspoken · Honesty

One fast physical melee unit with flat armor penetration. The first time it falls below 50% health, it briefly becomes untargetable. Clear reward: 200 team XP. Its killer gains 15 percentage points of armor and magic penetration.

### The Fading Passion · Commitment

One long-range physical splash attacker. Each attack deals 15% less damage than its preceding attack, down to 25% of its initial damage; this decay resets when the camp calms. Its attacks on the same target grant up to 30% attack speed in 6% steps. Changing focus, being crowd-controlled so it cannot attack, or calming the camp resets the attack-speed stacks. Clear reward: 400 team XP.

### The Inseparable · Independence

Two independently moving, targeting, and attacking flying ranged units with one shared health pool. They take less damage while close together, and each attack can chain once to one nearby enemy of its primary target. A shared-pool death removes both units and grants one clear reward: 200 team XP. The killer gains 15 armor and magic resistance, doubled while no other allied living hero is within 120 units.

### The Ledger of Love · Generosity

One ranged attacker records 25% of AP actually spent while a hero is within its configured local range, up to 300 AP; recording does not charge AP again. At the reserve threshold, it adds a stronger hit to its next attack and consumes the reserve. Clear reward: 100 team XP and 100 Ink. On death, unused stored AP is credited once to the killer team's shared AP pool, up to the AP cap.

## Configurable tuning values

Some combat values were not fixed in the brief, so compatible prior values were retained where they existed. New configurable values are in the corresponding stat sheets: Eternal Waiting's 15% two-turn debuffs, Fortified Heart's magical pulse scaling, Insatiable's 25% lifesteal, Unspoken's four-turn untargetability, Fading Passion's 35-unit splash and cadence behavior, Inseparable's 105-unit link radius/70% maximum damage reduction/56-unit chain at 50% damage, and Ledger's 170-unit AP-observation range/25% reserve damage conversion. These values are tuning choices, not derived balance constants.
