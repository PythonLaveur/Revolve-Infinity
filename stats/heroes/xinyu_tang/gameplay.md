# Xin Yu Tang — Le Data Scientiste

**Rôle :** mage contrôleur. Contrôle de zone et dégâts soutenus.

**Coût en Ink :** 1000. Les paramètres numériques de combat et ratios exacts sont dans les fiches de stats et de capacités du dossier.

## Attaque de base — Q : Intervalle de confiance

Tire deux crochets magiques en éventail. Ils partent en ligne droite dans des directions à ±20° de l’axe Xin Yu Tang–cible, sans décalage initial de position. Leurs ouvertures se font face et chaque crochet garde cette orientation vers l’intérieur pendant toute sa trajectoire, hitbox comprise. La traînée bleue commence au moment où le crochet converge; elle garde une largeur constante et trace progressivement un ruban plein le long de la trajectoire de convergence. Arrivés de part et d’autre de la cible, ils infléchissent leur axe de 70° pour suivre une trajectoire de convergence perpendiculaire à l’axe Xin Yu Tang–cible. Si un crochet touche un autre ennemi pendant sa trajectoire initiale, il amorce sa convergence vers la cible à cet endroit. Chaque crochet blesse toutes les unités ennemies qu’il traverse; la cible au point de convergence peut être touchée par les deux et subir deux fois les dégâts.

- **Intervalle entre les attaques :** représenté par le coût AC de l’attaque de base. Les crochets voyagent à 168 unités par seconde.
- Le type de dégâts, le scaling et les valeurs d’animation sont dans la fiche de stats.

## Compétences

### W — Hypothèse de normalité

Après un délai de deux tours, déclenche une frappe unique dans la zone ciblée, accompagnée d’une animation de 0,75 seconde. La frappe inflige des dégâts une fois, puis applique le ralentissement aux ennemis touchés. Dégâts et ralentissement sont maximaux au centre et décroissent selon une gaussienne 2D; le ralentissement n’est donc pas un effet de dégâts continus.

Pendant qu’un ennemi est ralenti par W, les projectiles de R convergent plus souvent vers lui. Leur vitesse ne change pas; chaque changement de direction aléatoire a davantage de chances de se diriger vers cette cible.

Les coefficients initiaux d’équilibrage et les durées sont centralisés dans sa fiche de capacité.

### E — Régression linéaire

Deux clics définissent deux points d’une droite infinie, affichée jusqu’aux bords de l’arène. Elle apparaît d’abord en pointillés, puis se matérialise après **2 fins de tour** et reste active pendant **6 fins de tour**. Un ennemi qui touche la droite est verrouillé dessus, sans être enraciné : son déplacement volontaire et involontaire est limité à la droite. Les poussées et repoussements ne conservent que leur composante parallèle.

La portée de sélection, l’épaisseur, le délai et la durée sont dans la fiche de capacité.

### R — Loi des grands nombres

Xin Yu Tang émet 20 projectiles dans toutes les directions. Ils persistent sur le terrain et, à chaque tour, suivent un déplacement brownien 2D plafonné à 140 unités. Une faible probabilité les fait dériver vers une cible ennemie; les ennemis ralentis par Hypothèse de normalité attirent un peu plus souvent leur trajectoire. Chaque projectile disparaît au premier impact avec une cible ennemie ou après 12 tours. Les monstres neutres ne sont ni recherchés ni touchés.

## Passive — Risk Management

Les dégâts infligés aux ennemis par l’attaque de base, Hypothèse de normalité et Loi des grands nombres convertissent 20 % de leur montant en énergie. Quand Xin Yu dépasse 50 énergie, 50 sont consommées pour ajouter un bouclier égal à 75 % de l’énergie consommée. Les boucliers successifs renforcent le même effet; il absorbe les dégâts magiques et psychologiques, et bloque les contrôles ainsi que les debuffs tant qu’il reste du bouclier. Les dégâts physiques traversent le bouclier.

## Cible de balance

- Référence : La Princesse de Clash Royale.
- Survivabilité effective visée : **3×** celle de la référence.
- DPS visé : **2,5×** celui de la référence.
- Portée d’attaque : **80 %** de celle de la référence.

Ces ratios expriment la cible de balance et sont traduits en valeurs initiales explicites dans `stats.js` et les fiches des capacités.
