# Alice, princesse de l’Aurore

**Classe :** rôdeuse de mêlée  
**Type de déplacement normal :** terrestre  
**Source d’équilibrage :** transposition de la fiche du jeu de société. Les distances exprimées en centimètres sont converties à raison de 14 unités d’arène par centimètre. Une case d’arène vaut 28 unités. La vitesse s’applique au tour propre d’Alice, qui revient une fois tous les deux tours globaux. Les règles d’objets ne sont pas reprises.

## Attaque de base — Lance du zénith

Alice frappe une cible terrestre admissible en mêlée et inflige **140 % de sa Force en dégâts physiques**. Sa lance est tenue au tiers arrière : le tiers postérieur dépasse derrière Alice, tandis que les deux tiers avant dépassent devant elle. Cette partie avant dépasse son bord d’une longueur égale à sa portée d’attaque. Chaque attaque montre une percée de lance de **0,8 seconde**, avec de petits éclats de sang et des étincelles. L’attaque coûte **14 AC** et ne coûte pas d’AP.

## Compétence 1 — Charge de l’aurore

Alice charge son momentum et devient immunisée aux repoussements. L’icône d’effet de la charge est cliquable : elle affiche le momentum accumulé, la progression de la charge et les dégâts physiques actuels de l’impact. La charge exige qu’au moins un ennemi soit visible. Pendant la charge, son taux de conversion du déplacement en momentum est de **35 %**. Après **2 de ses tours de charge**, Alice passe en mode **hoovering**; après **4 tours**, elle devient aérienne. Sa capacité maximale de momentum égale sa distance de déplacement de base, ce qui lui permet d’ajouter jusqu’à l’équivalent de son déplacement normal. La décroissance de momentum est ajustée pendant la charge pour atteindre cette capacité à son sixième tour.

La charge s’arrête si Alice ne voit plus d’ennemi, ou si elle subit un étourdissement, un enracinement ou un autre contrôle dur. Le silence ne l’interrompt pas. Quand son déplacement rencontre un ennemi, Alice empale le premier sur sa trajectoire et le déplace dans le sens de la charge sur une distance égale à **50 % de sa Force**. Le contact montre la même animation de percée et les mêmes éclats pendant **0,8 seconde**; leur intensité augmente avec le momentum d’Alice. Elle inflige les dégâts de son attaque de base, plus un bonus qui progresse avec la durée de charge et atteint l’équivalent d’une attaque de base après **6 tours**. La cible est étourdie pendant **2 tours**, puis Alice termine la charge et dépense son momentum.

Coût : **100 AP**, **0 AC**.

## Compétence 2 — Gantelet

Alice se couvre d’une bulle d’énergie violette pendant **2 tours**. Elle réduit les dégâts reçus de **35 %**, ou de **70 %** contre les attaques à distance dont la source est à plus de **112 unités bord-à-bord** et contre toute attaque de son ennemi marqué **H.A.I.** La bulle est visible autour de son icône et l’effet apparaît dans sa liste d’effets.

À l’expiration de la bulle, Alice reçoit une carte de réactivation gratuite qui reste jouable pendant **2 tours**. En la sélectionnant, le joueur vise un cône de **45°** devant Alice. L’aperçu montre ce cône avant le lancement. Alice concentre la bulle vers un point devant elle, puis libère la vague après une animation de **1 seconde** : des éclairs violets en dessinent d’abord la concentration, puis l’illustration de la vague d’énergie apparaît.

La vague frappe les héros ennemis dans le cône à **112 unités**; H.A.I. peut être atteint jusqu’à **168 unités**. Elle inflige **150 % de l’APT en dégâts magiques**, triplés contre les boucliers, et réduit les héros touchés au silence pendant **2 tours**. Les dégâts et le silence sont appliqués à la fin de l’animation. La réactivation ne coûte ni AP ni AC et ne pioche ni ne remplace de carte.

Coût initial : **250 AP**, **6 AC**.

## Compétence 3 — Jugement de l’Aube

Alice place une zone de rayon **84 unités**, à portée **140 unités**. Elle dure **8 tours propres à Alice**. Tant que la zone existe, H.A.I. ne change pas de cible. L’illustration d’arène fournie est centrée sur la zone et mise à l’échelle selon son rayon; elle ne modifie ni les collisions ni la géométrie de gameplay.

Les ennemis présents dans la zone perdent de l’armure et de la résistance magique : chaque réduction vaut **100 % de l’APT + 50 % de la pénétration fixe correspondante** pour l’armure, et **100 % de l’APT + 30 % de la pénétration magique fixe** pour la résistance magique.

À chacun des tours d’Alice, l’illustration d’éclair frappe une zone de rayon **14 unités** centrée sur l’ennemi présent le plus proche du centre du Jugement, avec la priorité de cible appliquée. Les ennemis touchés subissent **70 % de l’APT en dégâts magiques** et perdent **50 % de portée de vision pendant 2 tours**. H.A.I. est en plus ralenti de **20 %**.

Un ennemi est repoussé par le Jugement la première fois qu’il sort de la zone avant qu’Alice en soit sortie. H.A.I. est repoussé à chaque sortie de zone.

Coût : **350 AP**, **9 AC**.

## Passifs

### Mépris des lâches

Les attaques de base d’Alice infligent **15 % de dégâts supplémentaires** aux cibles dont la portée d’attaque dépasse **112 unités**.

### Vengeur impulsif

Lorsqu’un héros allié meurt, Alice marque comme **H.A.I.** l’ennemi vivant ayant la plus faible Force. Elle lui accorde une priorité de cible **×2,5** et inflige **15 % de dégâts supplémentaires** à ses attaques de base. Ce bonus s’ajoute à celui de Mépris des lâches.

H.A.I. porte l’icône du passif d’Alice. Le Jugement de l’Aube conserve cette cible jusqu’à la fin de la zone.

## Hoovering

Le hoovering est un état intermédiaire entre terrestre et aérien. Pour le ciblage et les attaques qui touchent les unités terrestres, Alice reste terrestre. Elle peut traverser la rivière sans pont et passer au-dessus des unités de taille strictement inférieure à **0,7**. Les bâtiments et unités de taille **0,7 ou plus** restent des obstacles physiques. Le vol complet commence au seuil supérieur de momentum et suit les règles aériennes communes.

L’éclair est rendu avec l’illustration `assets/heroes/effects/alice-skill-3-lightning.png`; l’effet visuel dure le temps standard d’affichage d’une zone de dégâts.

## Référence d’implémentation

Les valeurs sont dans `stats.js` et les trois fiches de capacité du même dossier. Les comportements résident dans `heroes/alice/`, le hoovering partagé dans `combat/units/movement_mode.js`. Les règles communes de déplacement sont décrites dans [`rules/movement.md`](../../../rules/movement.md).
