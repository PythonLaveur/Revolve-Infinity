# Runtime mechanics reference

This is the code-facing companion to [`rules/gameplay-reference.md`](../rules/gameplay-reference.md). It records shared runtime behavior that is easy to miss when reading a single hero or ability. For current balance values, use the referenced stat/config modules; this page describes their interpretation, not a second balance sheet.

## Runtime ownership and lifecycle

- `main.js` creates the game, menus, and browser renderer. `Game` owns match state and composes systems through `GameSystems`; it should coordinate calls rather than contain feature rules.
- Match phases are `menu`, `draft`, `loading`, and `battle`; `winner` ends play. Draft or All Random selects heroes, then selected hero behavior roots are loaded asynchronously. A match can continue with generic behavior after a hero-module load error, which is reported to the game event log.
- Hero modules are loaded by ID only for selected heroes. Summons and clones walk their `summonedBy` chain to locate the owning hero's hooks. Ability hooks are selected by the registered ability ID, not by a transient zone/projectile instance ID.
- The board holds troops, fixed arena structures, terrain, zones, delayed strikes, projectiles, effects, and neutral encounters. `Player` owns two hands/decks, resources, Academy progression, Hunting Strategy, pending next-deployment effects, and permanent dragon stack counters.
- A `Hand` keeps its configured size in regular cards; temporary ability actions may be displayed alongside them without consuming a deck slot. Playing, discarding, and expiring a temporary card never draws or recycles a deck card. Expiring actions are removed at the owner's end of turn using their configured turn number.

## Shared unit model and defaults

`CombatUnit` provides focus, AC, effects and lifecycle methods. `Troop` adds team, attributes, movement, target eligibility and combat range; arena turrets/bases use shared combat state but have structure-specific targeting and rendering. Jungle units are troops associated with a camp; the neutral dragon exposes per-team target proxies backed by separate bars.

Every troop requires `attackStyle` (`melee`, `ranged`, or `none`). If a stat sheet omits values, runtime defaults are: aggro 1, size 1 for ordinary units (0.5 for minions, drones, and summons), critical chance 0, critical-damage bonus 0, and tenacity 0. `size` sets radius to half a tile per size point. `mass` is separate. A missing movement type is treated as ground. Balance-relevant values should be explicit in the stat sheet even where runtime defaults exist.

## Generic effect weights

Some passives and skills trigger once per source or target, so counting every small summoned unit as a full hero could inflate those effects. `combat/units/effect_weight.js` provides `effectWeightOf`, `weightedUnitCount`, and `scaleEffectByUnitWeight`; callers opt in for each mechanic. Unclassified heroes and the dragon weigh 1. Minions declare `minionSize: 'large'` or `'small'` in their stats, with weights defined by `stats/constants/global.js`: large minions weigh 0.4 and small minions 0.2. Ninja members explicitly use the small class. Reby's foundries and guards use the large class; her scouts and drones use the small class. Jungle species use the class in their species sheet, copied to each spawned troop. A minion missing its class raises an error when a weighted effect reads it. This weight does not change damage, collision, mass, or target priority unless a mechanic opts into it.

## Energy resource

Heroes opt in with `usesEnergy`. The shared methods in `resources/energy.js` are `gainEnergy`, `loseEnergy`, and `consumeEnergy`; hero modules should not change `unit.energy` directly. Energy is clamped from 0 to the shared maximum. Any positive generation marks the current turn as active and refreshes the idle timer, including generation while already at cap. At each global turn end, a unit with energy that generated none increments its idle-turn count; after the two-turn grace it loses the configured flat amount each turn. Spending energy does not reset that timer. The shared resolution emits a resource number and animates the bar: gain uses a cyan pop and rebound, spending rises vertically, and hostile or idle loss follows a parabolic drift. The AP/Ink equivalence is a balance reference, not an automatic conversion.

Attack and sight range effects multiply their base range. Neutral camp monsters use their camp's radius as sight range; roaming fairies use their explicit species stats and never attack or flee. Melee attackers cannot target aerial units unless their stat sheet explicitly sets `canTargetAir: true`, even when `attackTypes` contains `air`. Percent penetration is clamped to 0–100; flat penetration can be reduced below zero by Sanctuary of Forgiveness, increasing effective resistance. Aggro changes candidate ordering only: distance to a target is divided by its aggro with a small positive floor.

## Effective attributes and modifiers

The unit reads base stats, Academy deployment modifiers, effects, dragon stacks and derived passives in a defined order. Academy upgrades are applied to a newly deployed copy of stats; existing units do not receive new purchases. Effects with a shared modifier group combine additively in their bonus over 1, then distinct groups multiply. Academy-derived passives read a common pre-passive snapshot and are applied simultaneously, so one derived passive cannot feed another. Dragon effects are team-owned and affect existing units when effective attributes are recalculated.

Effect applications merge or add stacks only when the ID, remaining duration, and all effect characteristics match, including numeric values. Applications with a different duration or value remain separate effect instances, even when they share an ID. Effect stack counts above one appear as a badge over the effect icon.

Movement available to the route planner includes speed modifiers. Physical `movementRemaining` is spent after accounting for the multiplier, so speed changes the distance represented by that budget.

## Momentum

Every troop sheet explicitly declares `momentumConversionRate`, `momentumMaximum` and `momentumDecayRate`; spawned units inherit these fields from their templates. The defaults are 0, 5 and 0.1 respectively, also defined in `stats/constants/global.js` as runtime fallbacks. Each troop has a shared momentum vector. Actual post-collision displacement adds a vector scaled by its effective conversion rate; the combined vector is capped by magnitude, not per-axis. At each team-turn start, every living mobile troop first applies exponential decay (`vector × (1 - decayRate)`), then drifts by the remaining vector even while stunned. This involuntary drift spends no voluntary movement budget and does not convert its own displacement back into momentum. Collision and terrain constraints still apply.

Rookie's Momentum Shield is one consumer of the shared mechanic: while active it adds a temporary conversion-rate bonus and grants movement speed based on the troop's current momentum. When the shield breaks or expires, its hero hook reads the shared momentum, clears it, and resolves the shield's burst. It does not keep a separate momentum vector.

Neutral fairies use up to two anchors per team: the most centerward living turret in each lane, then the most centerward remaining living tower on that team to fill missing anchors, including the king tower. A team with at least two living towers contributes two corners, so the route stays a quadrilateral while both teams have two or more towers. If one side has only its king, the three remaining anchors define the triangle's Steiner inellipse. If only both kings remain, the route is an ellipse with the king-to-king segment as major axis and bridge-center spacing as its width. For the initial axis-aligned rectangle, the ellipse is centered and tangent to all four sides, with semiaxes equal to half its width and height. Fairy speed uses the unit's normal movement stat as distance per turn. At each movement decision, the orbit angle is calculated by integrating the ellipse arc from the fairy's projected phase until that distance is covered, so the angle changes with the current position and ellipse dimensions. A track change invalidates cached movement and clears the old route without teleporting the fairy or starting a replacement movement in the same movement step. On a later movement decision, an off-track fairy projects to the nearest point on the ellipse, then targets one movement distance ahead in its current direction, so it rejoins while continuing to circle. Reward auras and visible ability zones show no text over the arena; clicking the outline opens an inspector with their name, effects, and remaining duration. Their death fields last 20 turns and have radius three arena tiles. Each fairy respawns independently after 20 turns. If its track is unchanged, it reappears opposite its death point; if turret destruction changes the track, it chooses the point on the new track farthest from its death position.

## Basic attack and AC resolution

An ordinary basic attack requires battle phase, a living non-disabled attacker with a basic-attack profile, an eligible living target inside edge-to-edge attack range, and enough AC. Buildings with a basic-attack profile use the same resolver; special units such as drones may use their own charge behavior. The attack pays its AC cost before hero pre-attack hooks, so an effect triggered by spending AC (such as bleed) resolves before the attack itself. A pre-attack hook can replace the normal attack, as Rayka does to create a storm.

Damage scaling sums the configured coefficients of Force, ATK, APT, and HP, then rounds. Basic attack target-maximum-HP damage is added before critical multiplier. Critical chance is clamped to 0–100%; a successful basic crit uses `(150 + criticalDamage) / 100`. An attack profile can opt out of critical hits. The hit then applies resistance/penetration and applicable structure multiplier, before the central damage pipeline. Ranged attacks use projectile visuals; melee attacks use shared swing, punch, hook, shove, and stab animations, with weapon-specific swing animation available for heroes that carry a visible weapon.

AC is accumulated when a valid focus exists. A stun resets AC to its initial value. Starting a turn without focus resets to initial AC; with focus, a unit adds its configured AC generation to all remaining AC. There is no one-attack-cost cap: the automatic combat cycle spends enough AC for every attack it can resolve before end-of-turn effects. Turn-end preparation resets AC only when focus is absent. Arena towers and summoned buildings use the same AC generation, focus, stun, and effect-duration rules as other units; their immobility and building-specific targeting/damage properties remain data-driven. Spending AC triggers each active bleed instance once for that spend operation.

The automatic attack resolver includes active-team troops, that team's arena towers, and enraged jungle monsters. Troops and towers use the same basic-attack resolver and AC ordering. It performs passes: each actor is offered at most one attack per pass, ordered by AC remaining after one attack, with stable roster order for ties. It rebuilds candidates for another pass after the current pass. The end-turn combat cycle alternates automatic attacks, automatic movement, then attacks again until movement stops; only then do end-turn effects and timers resolve. This detail differs from a continuously resorted single-action priority queue.

## Central damage and healing pipeline

All ordinary damage goes through `DamageResolutionSystem.applyDamage`; healing goes through `applyHealing`. These entry points record history and floating numbers and notify hero hooks. `onAttacked` is dispatched once for each positive hostile damage application before shields and damage-delay effects absorb it, so a passive can respond to being attacked even when no HP is lost. Directly changing HP inside a new ability bypasses these features and should be avoided.

The damage path applies incoming-damage hero modifiers, team/skill damage multipliers, dragon vulnerability, building modifiers and jungle link reduction; then it checks ranged protective domes, target shields and damage-delay effects, applies health damage, records events and runs hit/death hooks. Exact ordering matters: damage delayed by the Borrowed Damage effect skips a second delay conversion and skips amplification/fragile recursion. Death rewards and explosions are guarded to run once. Arena structures get score or win resolution after a hit.

The health-bar chip and floating number are presentation records of resolved damage. Numbers are capped to the latest 80 entries. Damage numbers are rounded for display, while combat history stores integer totals. Healing records only the amount actually restored after the max-HP cap. The dragon target proxy rejects healing and status effects.

## Ability validation, spending, and targeting

Ability sheets use `apCost` for the player's AP pool and `acCost` for the caster's AC pool. Hero cards use `inkCost` for their Ink cost.

The central cast flow validates battle/winner state, ownership, AP and AC affordability, custom hero validation, target type/faction, and range/placement. Custom validation receives the attempted point coordinates, allowing a hero module to restrict an area target to a neighborhood around valid units before costs are spent. It resolves the custom cast/activation or generic effect and only then consumes the card/resource on a successful cast. Zone, direction, unit and self targeting have separate generic paths. Directions are clamped to max range; line/arc tests account for target radius. Direct-damage abilities can include troops, buildings, arena structures, and the neutral dragon, subject to each ability's target filters and structure multiplier. Area targeting can succeed with no target when the ability allows it.

Zone and strike resolution is on global turn-end ticks. A zone is added before zone damage ticks; the resolver iterates zones created during a tick as well, so a chained zone created by an `onZoneHit` hook can deal its first tick immediately. A zone can apply either damage or a set of field effects. Field effects resolve against troops and arena towers by team; damage zones include arena towers only when configured. Delayed strikes decrement their timer first and impact when it reaches zero. Ricochet targeting begins with the first line hit, then selects the nearest eligible target within the previous hit's configured ricochet range. Empty-direction casts can still show their projected ray when allowed.

## Timed effects

`EffectSystem` rejects all effects on the neutral dragon target proxy. It normalizes labels, icon and category; applies tenacity to negative durations and optimism to buffs with stochastic rounding; then refreshes or stacks effects according to ID, `refreshOnly`, `stacking`, stat modifiers and optional stack cap. A focused target must remain inside both current attack range and current sight range, so sight reductions can invalidate focus. Blind is a standard negative control that prevents basic attacks until it expires or is cleansed. Turn-duration effects tick at the turn-end status phase; second-duration effects tick in frame updates. Expired and depleted effects notify hooks where applicable.

Hard control used by the shared combat resolver includes stun, airborne and knock-up variants; confusion blocks manual movement. Some other controls (for example silence) are represented as effect types and are enforced by the ability validation/hero rules that own their behavior. Control immunity is target-specific; neutral dragon is globally immune.

## Deployment, movement and terrain

Manual deployment validates resources, bounds, terrain, fixed structures, neutral dragon, enemy inhibition and fixed troop buildings before solving unit overlap. It plans pushes without mutating positions; failure cancels the card and cost. After the placement plan succeeds, it records one deployment per card (a multi-unit card is one squad event), spends Ink, replaces the card and applies the planned positions. Each manually deployed member receives a standard timed `stun` effect, so it uses shared control handling, duration reduction and expiration. Queued deployment effects are keyed to a hero ID: only that hero's next successful card deployment consumes them, and squad deployments apply them to every member. Automatic summons try the push solver, then a short nearby position search; summon creation is not cancelled by a failed push solve.

Manual movement is limited to the active team's controllable unit, requires no current animation, and is blocked by confusion. It keeps movement within the available terrain-adjusted budget and rejects a command that would take an existing focus beyond attack range. Terrain is tested along the whole segment. Automatic pathfinding ignores mobile troops while planning but respects hard terrain and structures; collision response then handles pushable troops. A skill displacement may temporarily ignore mobile unit collisions while retaining terrain and fixed-structure constraints; on stop, the deployment push solver resolves any overlap around that unit. Ground river crossing uses the unit center on a bridge. The exact movement queue and timers are documented in [`rules/movement.md`](../rules/movement.md).

## Arena structures, neutral systems, and end-turn ordering

Turrets and the king tower use the shared unit focus, AC, attack, status, and effect-duration handling. Their stat sheet opts out of neutral-monster and bridge targets, and their ranged basic attacks use the shared projectile and damage pipeline. As stationary buildings, they do not enter movement resolution. Buffs and debuffs use the same effect system as for troops, including defense and AC-generation modifiers.

Jungle anger and visibility belong to the camp; monster focus/AC are per monster except shared-health encounters. Four camps spawn along the arena's long walls, each midway in depth between its side's inner and outer turret. Camp deaths route through their camp; only registered roaming fairies route through the fairy manager for their zone and respawn behavior. Reward-zone auras render above scenery and below troop sprites; Catharsis entrance explosions render above units, and Rayka's animated storm overlays units and the neutral dragon. Calm camps regenerate and roam; active camps target and attack within camp rules. Dragon focus and health/shield bars are per team. Jungle and dragon rewards update shared player records through their domain systems.

At an end-turn, the active team's automatic attack/move cycle repeats attacks then movement until movement stops. End-turn preparation follows, then jungle/camp resolution, zones, hero hooks, delayed damage, effects (including arena towers), terrain patches, building lifetimes/spawns and removal happen in a fixed sequence. Then dragon stacks heal as applicable, active team changes, central hazard and neutral timers tick, resources generate, AC/effects are prepared through the shared unit behavior, and beginning-of-turn automatic movement starts. Changing this order can change whether a newly created zone ticks immediately or whether a just-expired effect protects against end-turn damage.

## Sources to audit when rules change

| Rule area | Code/data source |
| --- | --- |
| Match lifecycle, turn ordering and summary | `core/game.js`, `core/turn_manager.js`, `core/match_summary.js` |
| Global/map balance values | `stats/constants/global.js`, `stats/maps/arena_1.js` |
| Targeting, attacks and AC | `combat/units/troop.js`, `combat/combat_system.js`, `combat/automatic_combat.js` |
| Damage, healing, history and death events | `combat/damage_resolution.js`, `combat/history.js` |
| Ability validation and generic resolution | `combat/abilities/system.js`, `combat/abilities/resolution.js` |
| Effects | `combat/effects/catalog.js`, `combat/effects/system.js` |
| Player commands, deployment and aim noise | `core/player/` |
| Automatic movement, pathfinding and collisions | `core/movement/` |
| Per-frame updates | `core/frame_update.js` |
| Arena constraints and central hazard | `map/arena_system.js`, `map/board.js` |
| Resources, hands and upgrades | `resources/player.js`, `resources/cards/`, `academy/` |
| Camps, roaming fairies and neutral dragon | `jungle/`, `stats/monsters/`, `stats/dragons/` |

Roaming fairies share one orbit/zone manager in `jungle/minor_monsters/wanderers.js`, with per-species behavior modules and stat sheets. The manager caches the maximum-area inscribed ellipse for the current surviving outer-turret geometry and increments a track revision when it changes. Collision displacement does not teleport a fairy; at its next movement decision it projects to the ellipse and targets one orbit step ahead. Reward-zone auras are evaluated from current unit positions and stat getters, while the entry trigger is recorded once per unit and zone after physical collision resolution.
