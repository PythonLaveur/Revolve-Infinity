# Jungle monsters --- design specification

Nine neutral camp archetypes. All sprites are static 256 × 256 RGBA PNGs, centered on transparent canvases. Spawn independent instances for squads and pairs; render shadows, health bars, and the linked filament in the game engine. These are prototype assets extracted from concept art, not animation sheets; some dark edges may need cleanup. Numerical values not specified below are intentionally left for balancing. AP means the spendable ability resource, not ability power.

  Camp                   Sprite                                        Count
  ---------------------- ------------------------------------------- -------
  Monument Of Patience   `jungle_sprites/monument_of_patience.png`         1
  Unsent Letter          `jungle_sprites/unsent_letter.png`                6
  Carapace 07            `jungle_sprites/carapace_07.png`                  1
  The Borrower           `jungle_sprites/the_borrower.png`                 1
  Exception              `jungle_sprites/exception.png`                    4
  The Redacted           `jungle_sprites/the_redacted.png`                 1
  Fading Argument        `jungle_sprites/fading_argument.png`              1
  Distance Entity        `jungle_sprites/distance_entity.png`              2
  Inventory Of Nothing   `jungle_sprites/inventory_of_nothing.png`         1

## 1. Monument of Patience

An ivory monument with rotating golden rings, embodying patience. Immobile, very high HP, long-range magical attacks, slow attack speed. **Permanence:** immune to displacement.

## 2. Unsent Letters

Six fragile flying origami entities representing unexpressed thoughts. Each has independent HP, low defenses and fast ranged attacks. **Correspondence:** each surviving letter gains attack speed for every other surviving letter. Reuse the individual sprite six times.

## 3. Carapace-07 --- Armored Custodian

Flying crab/combat helicopter hybrid representing obsolete purpose. High armor, moderate HP. Alternates physical cannon attacks and magical energy pulses. **Defensive Configuration:** periodically increases its armor by retracting its claws.

## 4. The Borrower

A porcelain vessel with violet ribbons, embodying dependence. Very high magic resistance, moderate HP and armor, high lifesteal. **Borrowed Existence:** excess lifesteal healing becomes a temporary shield.

## 5. The Four Exceptions

Four independent fragile melee constructs representing exceptions to universal rules. Moderate attack speed. **Outside the Rules:** basic attacks deal true damage. Reuse the sprite four times.

## 6. The Redacted

A partially censored swordsman embodying erased information. Fast melee physical attacker with high armor penetration and moderate HP. **Classified:** the first time HP falls below 50%, briefly becomes invisible; attacking breaks invisibility. Reset the trigger on camp reset.

## 7. The Fading Argument

An acoustic artillery construct embodying repetition. Ranged physical splash attacks, high initial damage, moderate range, slow attack speed. **Diminishing Conviction:** after each attack, multiply current attack damage by 0.85, floored at 25% of base damage. Reset on leaving combat. Attack n deals base ATK × max(0.25, 0.85\^(n−1)) before mitigation.

## 8. The Distance Between Us

Two floating geometric entities embodying intimacy and independence. Shared HP pool, moderate mixed damage. **Relational Geometry:** close separation increases armor and MR; moderate separation increases attack damage; maximum separation activates a damaging filament between them. Spawn two instances of the sprite and draw the filament dynamically. Apply damage to the shared pool once per hit on each entity; distance thresholds and bonuses are tuning parameters.

## 9. The Inventory of Nothing

A levitating cabinet embodying the obsession with quantification. Moderate HP, balanced defenses, low ranged damage. **Conservation of the Unquantifiable:** stores a portion of AP spent by nearby champions without deducting extra AP. At 100 stored AP, releases a powerful area attack and empties its storage. If killed before release, the killer recovers the stored AP, subject to their normal resource cap. Storage fraction and radius are tuning parameters.
