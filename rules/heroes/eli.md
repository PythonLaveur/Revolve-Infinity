# Eli: detailed hero interactions

The player-facing kit and current numeric values are in [`stats/heroes/eli/gameplay.md`](../../stats/heroes/eli/gameplay.md) and its sibling stat sheets. This page records resolution details that are easy to miss.

- Deploying Eli applies a six-turn attack-range multiplier and a basic-attack damage-type override to every living allied arena turret. The king tower is not included. Chef d’œuvre suprême extends both effects by two turns when they are still active.
- Eli's basic action has no target and deals no damage. It spends 6 AC, gains 9 energy through the shared energy system, and still uses her nominal attack range for focus and movement. Reaching 90 energy consumes 90 and spawns three dolls.
- Doll basic attacks are ordinary shared AC attacks. Doll hits mark a target for the current global turn, including attacks first absorbed by a shield. If that target is a hero or large minion and dies later in the same turn, Eli creates one allied doll at its death position.
- A swarm applies separate periodic physical damage from each carrier. It counts ticks per target and propagates after the fourth tick; a death transfer searches within 56 world units. The damage uses the shared resistance, history, floating-number, death and effect hooks.
- Recycled armor reductions are independent timed effects. Each hit removes another 5% multiplicatively. A nearby reduction adds a shield whose size is three times the current armor removed; nearby allied summon deaths use 30% of that summon’s max HP.
- The golem is tagged as a building for target choice and collision rules, while `mobileBuilding` allows its own pathfinding. It can move inside a 70-unit leash from its anchor; its attack range, AC, disarm effects and expiration use shared systems. Damage threshold is tracked per attacker and the attacker is disarmed once that attacker passes the 50% max-HP threshold.

The implementation belongs to `heroes/eli/`; the combat modules only provide targetless attacks, mobile-building movement and generic effects that any future hero can reuse.
