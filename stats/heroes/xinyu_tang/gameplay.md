# Xin Yu Tang — Le Data Scientiste

**Rôle :** mage contrôleur. Contrôle de zone et dégâts soutenus.

**Coût en Ink :** 1000. Les paramètres numériques de combat et ratios exacts sont dans les fiches de stats et de capacités du dossier.

## Attaque de base — Q : Intervalle de confiance

Tire deux crochets magiques en éventail. Ils partent en ligne droite dans des directions à ±20° de l’axe Xin Yu Tang–cible, sans décalage initial de position. Leurs ouvertures se font face et restent orientées vers l’intérieur de l’intervalle pendant le trajet. Arrivés de part et d’autre de la cible, ils infléchissent leur axe de 70° pour suivre une trajectoire de convergence perpendiculaire à l’axe Xin Yu Tang–cible. Si un crochet touche un autre ennemi pendant sa trajectoire initiale, il amorce sa convergence vers la cible à cet endroit. Chaque crochet blesse toutes les unités ennemies qu’il traverse; la cible au point de convergence peut être touchée par les deux et subir deux fois les dégâts.

- **Intervalle entre les attaques :** représenté par le coût AC de l’attaque de base. Les crochets voyagent à 168 unités par seconde.
- Le type de dégâts, le scaling et les valeurs d’animation sont dans la fiche de stats.

## Compétences

### W — Hypothèse de normalité

Fait tomber une gaussienne 2D sur la zone ciblée. Les coefficients de dégâts et de ralentissement de la fiche sont leurs maxima au centre; les deux effets décroissent continûment selon la densité gaussienne normalisée à 1 au centre.

Pendant qu’un ennemi est ralenti par W, les projectiles de R convergent plus souvent vers lui. Leur vitesse ne change pas; chaque changement de direction aléatoire a davantage de chances de se diriger vers cette cible.

Les coefficients initiaux d’équilibrage et les durées sont centralisés dans sa fiche de capacité.

### E — Régression linéaire

Deux clics définissent deux points d’une droite infinie, affichée jusqu’aux bords de l’arène. Elle apparaît d’abord en pointillés, puis se matérialise après **2 fins de tour** et reste active pendant **6 fins de tour**. Un ennemi qui touche la droite est verrouillé dessus, sans être enraciné : son déplacement volontaire et involontaire est limité à la droite. Les poussées et repoussements ne conservent que leur composante parallèle.

La portée de sélection, l’épaisseur, le délai et la durée sont dans la fiche de capacité.

### R — Loi des grands nombres

Xin Yu Tang émet 20 projectiles dans toutes les directions. Ils persistent sur le terrain et, à chaque tour, suivent un déplacement brownien 2D plafonné à 140 unités. Une faible probabilité les fait dériver vers une cible ennemie; les ennemis ralentis par Hypothèse de normalité attirent un peu plus souvent leur trajectoire. Chaque projectile disparaît au premier impact avec une cible ennemie ou après 12 tours. Les monstres neutres ne sont ni recherchés ni touchés.

## Passive — Risk Management

Les dégâts infligés aux ennemis par l’attaque de base, Hypothèse de normalité et Loi des grands nombres chargent la réserve d’énergie. À partir d’un seuil, l’énergie est convertie en un bouclier anti-magique. Tant que ce bouclier est actif, Xin Yu Tang est immunisé aux effets de contrôle.

Le seuil initial est calibré pour qu’environ **3 attaques de base contre une cible sans résistance** déclenchent le bouclier. Le bouclier absorbe uniquement les dégâts magiques et applique l’immunité au contrôle via le système générique des effets.

## Cible de balance

- Référence : La Princesse de Clash Royale.
- Survivabilité effective visée : **3×** celle de la référence.
- DPS visé : **2,5×** celui de la référence.
- Portée d’attaque : **80 %** de celle de la référence.

Ces ratios expriment la cible de balance et sont traduits en valeurs initiales explicites dans `stats.js` et les fiches des capacités.
