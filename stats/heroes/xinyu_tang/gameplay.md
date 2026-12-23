# Xinyu Tang — Le Data Scientiste

**Rôle :** mage contrôleur. Contrôle de zone et dégâts soutenus.

**Coût en Ink :** 1000.

## Attaque de base — Q : Intervalle de confiance

Tire un intervalle de confiance perpendiculairement à la direction du tir. L’intervalle s’élargit avec la distance parcourue, puis ses deux bords convergent au niveau de la cible actuellement focus par Xinyu. La convergence ne provoque pas d’immobilisation.

- **Intervalle entre les attaques :** 3,5 secondes.
- L’image ne précise pas le type ni la formule des dégâts, la portée, la largeur initiale ou le taux d’élargissement.

## Compétences

### W — Hypothèse de normalité

Fait tomber une distribution gaussienne 2D sur la zone ciblée. Les dégâts et la force du ralentissement suivent la densité de probabilité de cette loi : ils sont maximaux au centre et décroissent en s’en éloignant.

Pendant qu’un ennemi est ralenti par W, les projectiles de R convergent plus souvent vers lui. Leur vitesse ne change pas; chaque changement de direction aléatoire a davantage de chances de se diriger vers cette cible.

L’image et les précisions fournies ne définissent pas l’écart-type, la durée du ralentissement, le rayon, les dégâts ni l’intensité du ralentissement.

### E — Régression linéaire

Trace une ligne droite. Elle se matérialise après un délai de **2 tours** et reste présente pendant **6 tours**. Un ennemi qui touche la ligne y reste collé jusqu’à la fin du sort et ne peut se déplacer que le long de celle-ci.

La portée, la longueur de la ligne et les règles de sortie à la fin de l’effet restent à préciser.

### R — Loi des grands nombres

Tire de nombreux petits missiles mathématiques. Ils suivent des trajectoires aléatoires de type mouvement brownien, mais convergent en moyenne vers les ennemis. Contre une cible ralentie par W, les changements de direction favorisent davantage cette cible, sans augmenter la vitesse des projectiles.

## Passive — Risk Management

Les dégâts infligés aux ennemis par Q, W, E et R chargent une réserve d’énergie. À partir d’un seuil, l’énergie est convertie en un bouclier anti-magique. Tant que ce bouclier est actif, Xinyu est immunisé aux effets de contrôle.

Le seuil doit être calibré pour qu’environ **3 attaques de base Q contre une cible sans résistance** suffisent à déclencher le bouclier. Cela inclut donc les dégâts de Q dans la charge d’énergie. La quantité absorbée par le bouclier, les dégâts qui le consomment et le traitement de l’énergie excédentaire ne sont pas encore définis.

## Cible de balance

- Référence : La Princesse de Clash Royale.
- Survivabilité effective visée : **3×** celle de la référence.
- DPS visé : **2,5×** celui de la référence.
- Portée visée : **80 %** de celle de la référence.
- Intervalle d’attaque de base : **3,5 secondes**.

Ces ratios expriment la cible de balance; les statistiques absolues correspondantes restent à reporter dans le fichier de stats lors de l’implémentation.
