# Milo

Milo is a small ground marksman and healer. His water pistol alternates between damaging enemies and healing allies, while his water abilities slow enemies, create puddles and protect his team from psychological damage. He can also help nearby allies share harmful effects between them.

## Stand by Me

Each point of health Milo actually restores also removes 0.25 points from each existing psychological damage meter on that ally.

## Water Pistol

Milo fires a single jet of water at a visible enemy in range. On impact, the jet ricochets to the nearest eligible ally, then enemy, then ally, then enemy, choosing each next target within 70 units of the previous target. Each bounce is animated and resolved one at a time; each target is hit at most once, and allied hits heal. Milo's range increases while he stands in one of his puddles or in the river's shallow water. Numeric values are in the hero stat sheet.

## Water Bomb

Milo throws a delayed water bomb at a chosen area. When it lands, it damages and pushes ground enemies outward, then leaves a puddle. An enemy pushed into the puddle slides and is briefly immobilized. The impact, displacement and stun all use the shared damage, displacement and control systems.

## Never Alone / One for All

Milo calls a companion beside an ally. The companion follows the nearest allied hero and grants nearby allies psychological resistance based on Milo's APT. Reactivating the skill previews the affected radius around Milo and the companion. The player then inspects nearby allied heroes and the companion, chooses harmful transferable effects one by one for the shared pool, and assigns pooled effects to eligible participants. Any effects left at the end go to Milo, then the companion if present, then Milo. The companion is the only minion eligible for this exchange. The stat sheet defines the donation and reception health thresholds and per-participant limits. Non-purgeable effects can still be transferred when they explicitly allow transfer.

## Dad!

Milo calls his father's hydroplane with a directional skill shot. After a delay, the plane flies from behind Milo to the arena edge along the selected direction and drops animated blocks of water across its path. Damage, slowing and healing resolve as the plane reaches each unit, rather than all at the end of the flight. Ground enemies along the route take damage and are slowed; allies are healed. A central band strengthens both damage and healing, and the whole route remains covered in puddles.

## Stats and implementation

The numeric values and ability ratios are stored in the stat sheets in this folder. Behavior is implemented in `heroes/milo/`; artwork is grouped in `assets/heroes/milo/`. See [psychological damage rules](../../../rules/psychological-damage.md) for shared meter and resistance behavior.
