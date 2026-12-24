# Combat stat normalization

This sheet records the current normalization pass for hero, minion, and turret combat stats. The per-character files in `stats/` remain the runtime source of truth; this document explains how their health and damage attributes were selected.

## Reference scale

- Clash Royale level 9 values are converted to this game's scale by dividing by 5. Rookie's target is 120 effective HP, using the supplied Musketeer example (600 / 5).
- The reference average is a unit with Lumberjack level 9 HP and Valkyrie level 9 DPS. On this scale that is approximately 212 effective HP and 29 DPS-equivalent. Resistance 50 / 50 defines the average resistance profile.
- Effective HP before role bonuses is `HP * (2 + armor / 100 + magicResist / 100) / 2`.
- The role bonuses below are added to that effective-HP target. Stored HP is rounded to an integer after dividing the target by the resistance multiplier, so the displayed results can differ by less than 1 effective HP.

The selected role baselines are design estimates for this roster, not claims that every hero is a direct one-card Clash Royale conversion. Rookie's baseline is 100 effective HP; its 20% fragile-DPS allowance brings it to 120.

## Hero health and resistance targets

| Hero | Baseline effective HP | Fragile DPS | Tank | Resistance | Specialist | Final effective HP (approx.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Eli | 174 | 0% | 0% | 0% | 0% | **174** |
| Burrower | 150 | 10% | 0% | 6% | 12% | 192 |
| Macron (placeholder stats) | 170 | 15% | 0% | 3% | 2% | 204 |
| Hugo | 280 | 0% | 10% | 4% | 0% | 319 |
| Kaguya | 145 | 0% | 0% | 6% | 7% | 163 |
| La Grande Fleur | 194 | 0% | 0% | 0% | 0% | **194** |
| David Lisnard | 284 | 0% | 0% | 0% | 0% | **284** |
| Ninja (each) | 15.6 | 20% | 0% | 0% | 1% | 19 |
| Ranger | 115 | 15% | 0% | 3% | 2% | 138 |
| Rayka | 190 | 5% | 0% | 2% | 4% | 211 |
| Reby | 200 | 0% | 0% | 0% | 0% | 200 |
| Rookie | 100 | 20% | 0% | 0% | 0% | **120** |
| Scout | 90 | 15% | 0% | 3% | 2% | 108 |
| Susan | 292 | 0% | 0% | 0% | 0% | **292** |
| Sentinel | 250 | 0% | 8% | 7% | 8% | 308 |
| Claire | 145 | 8% | 0% | 3% | 0% | **161** |
| Medhi | 310 | 0% | 10% | 8% | 12% | 403 |

Resistance profiles are role-based. The average remains 50 / 50; fragile skirmishers sit lower, while tanks and specialists trade one resistance type against the other. Resistance bonuses compensate for percent penetration; specialist bonuses compensate for opponents choosing whichever damage type is more effective. The bonuses are balance allowances folded into HP, not extra runtime effects.

David Lisnard uses Valkyrie level 9 as a direct reference: `1,579 / 5 × 0.90 = 284.2` effective HP. With his 45 / 45 resistance profile, this is stored as 196 raw HP. His 44 damage per attack and 15 AC cost preserve approximately Valkyrie's converted 146.7 DPS under the basic-attack cost formula.

Susan uses the level-9 Clash Royale Knight as her reference: about 1,460 HP and 139 DPS, converted to a target of 292 effective HP and 27.8 DPS. Her 172 raw HP and 70 / 70 resistances give about 292 effective HP with the game's formula, leaning into defense while keeping raw HP moderate. Force 26.5 at 115% produces about 30 damage per basic attack; at 11 AC against ATT 28 this is about 27 damage per 10 AC. Her energy-based resistance multiplier is `1% × current energy`, doubled by Éveil génique. These are explicit values in `stats/heroes/susan/stats.js`.

## Attack attributes and force

- `atk` and `apt` are now on a compact, readable scale: 10 is the default for an attribute that does not scale basic attacks or abilities; attributes used by attacks or skills rise with their role. The level 9 Valkyrie reference is about 29 DPS-equivalent after conversion. Attack-profile scaling still determines each hit, so these attributes are not themselves a literal DPS value.
- The average unit has 20 force. Light units and minions are below it; frontliners and large tanks are above it. Force affects voluntary pushing; mass remains a separate stat used by displacement weighting.
- Every stat profile declares `attackStyle` explicitly as `melee`, `ranged`, or `none` for non-attacking buildings. Animations and ranged-hit interactions use this tag, never a range threshold; `attackTypes` continues to describe which targets an attack can hit.
- Ninja's 7-unit group is evaluated per body for HP. At level 9 a Clash Royale Skeleton has 67 HP, so 1.4 skeletons convert to 18.76 effective HP here. Ninja has 16 raw HP and 20 / 15 resistance, giving about 18.8 effective HP per body.
- Reby drones and foundry troops inherit HP and attack from their owning Reby's HP/ATK through the existing spawn scaling. Their individual resistance, force, mass, and attack profile remain in `stats/heroes/reby/stats.js`.
- The Reby foundry scout and guard each use 8 AC: their spawned ATK is derived from Reby and their rounded basic damage stays proportional to that ATK. Kamikaze drones keep 0 AC because they rush and detonate automatically.
- Non-attacking foundry buildings keep zero ATK/APT/force; those values have no combat use for them.

## Basic attack AC costs

Basic attack costs are set from the unmitigated damage of one basic attack against one target:

`attackCost = round(raw attack damage / damage-type DPS stat * 10)`

Physical attacks use ATK as the DPS stat; magical attacks use APT, even when the profile's damage happens to scale from the other attribute. This keeps the example `40 damage / 25 ATK * 10 = 16 AC` consistent. For Rayka, the raw damage across the base two-turn storm is counted as one attack. Kaguya's basic action heals rather than damages, so its cost remains a separate healing balance value. Splash and resistance do not change the per-target AC calculation.

Minion and jungle-monster basic attacks use that ratio directly as their primary stat scaling: `scaling = attackCost / 10`. Their stat sheets store the source attribute explicitly as `atk` or `apt`, matching the attribute named by `basicAttack.scaling`; for example, an attack costing 14 AC uses 1.4 ATK or APT scaling against that attribute's value. Special summons that do not make a basic attack, such as Reby's zero-AC kamikaze drones, keep their dedicated effect damage.

| Hero | Raw damage per attack used | DPS stat | AC cost |
| --- | ---: | ---: | ---: |
| Eli | No damage (summons) | — | 6 |
| Burrower | 31 | ATK 24 | 13 |
| Macron (placeholder stats) | 34 | ATK 21 | 16 |
| Hugo | 30 | ATK 20 | 15 |
| La Grande Fleur | 3 | APT 30 | 3 |
| David Lisnard | 44 | ATK 29 | 15 |
| Ninja | 32 | APT 29 | 11 |
| Minato | 21 (60% Force) | ATK 17 | 15 |
| Rayka | 18 over 2 storm turns | APT 29 | 6 |
| Rookie | 29 | APT 29 | 10 |
| Scout | 14 | ATK 18 | 8 |
| Sentinel | 14 | ATK 18 | 8 |
| Claire | 41 | ATK 31.5 | 13 |
| Medhi | 40 | ATK 22 | 18 |

Minato's 60% Force base attack is a deliberate exception to the usual ATK scaling: the ability costs 15 AC as specified by his design. His hero sheet sets the 1.5 building damage multiplier and building target preference.

## Turrets

Inner and outer turrets use 30 armor and 30 magic resistance. The king tower uses 40 / 40. Their CR level 9 references are 2,534 HP / 90 damage per shot for a Princess Tower and 4,008 HP / 90 damage per shot for the King Tower. Converted damage is divided by 5: King 18, inner/outer 14.4 (80%).

Arena towers do not receive the tank, squishy-DPS, resistance, or specialist HP bonuses. Their raw HP is set directly from the CR reference after the 1:5 scale conversion and the requested cut: King `4,008 / 5 * 0.90 = 721` HP; inner/outer `2,534 / 5 * 0.70 = 355` HP. Their resistances still mitigate incoming damage normally, but do not alter this HP calculation. Ranges and inhibition multipliers are unchanged.

Turrets and the king tower use the common AC attack schedule: 15 AC per shot, 15 starting AC, and 15 AC generation per focused turn. They fire at the end of their owner's turn and share attack ordering by post-attack AC with heroes and minions. Jungle monsters use their stat-sheet `attackCost`, `initialAC`, and `acPerTurn` values instead of a separate attack cooldown. The elemental dragon retains its dedicated turn-end attack system.
