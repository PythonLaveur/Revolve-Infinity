# Minöa

**Type :** héroïne terrestre

**Rôle :** artilleur magique, anti-isolation et manipulation psychologique.

## Statistiques de référence

| Statistique              |                    Valeur |
| ------------------------ | ------------------------: |
| Coût en Ink              |                       600 |
| Vie                      |                        69 |
| Force                    |                        12 |
| ATK                      |                        10 |
| APT                      |                        22 |
| Mouvement                | 49 unités par tour propre |
| Vitesse d’action         |                        15 |
| Stockage d’action        |                         8 |
| Armure                   |                        50 |
| Résistance magique       |                        80 |
| Portée d’attaque de base |                182 unités |
| Taux critique            |                      10 % |
| Dégâts critiques         |                         0 |
| Taille                   |                    Petite |

Son tour propre revient une fois tous les deux tours globaux.

## Attaque de base — Flèche brûlante

Minöa inflige 100 % de son APT en dégâts magiques à une cible ennemie. Son attaque automatique priorise la cible ennemie la plus éloignée parmi les cibles valides à portée.

Portée : 182 unités. Coût : 10 AC, 0 AP.

## Passif — Passion brûlante

Les dégâts magiques directs infligés par Minöa appliquent également des dégâts psychologiques passionnels égaux à 50 % des dégâts magiques après réduction. Les dégâts générés par la passion elle-même ne déclenchent pas cette conversion.

### nouvelle mécanique générique : Dégâts psychologiques (à déplacer dans rules)

Ces dégâts ne réduisent pas les pv usuelles de la cible mais alimentent une jauge séparé. Chaque type de dégâts psychologiques a sa propre jauge, tosu ont un seuil égale à 50% des pv max de la cible. en général ces dégâts appliquent un debuff progressif et un effet burst en atteingnat le seuil. ils de décroit pas automatiquement après quelques tours sans en subir contrairement aux énergies et peuvent qu'être soignée avec certains soins spécifique ou il est précisé explicitement que ça soigne les dégâts psychologiques.

### Dégâts psychologiques passionnels

La passion est une famille générique de dégâts psychologiques. Elle alimente une jauge propre à chaque unité sans directement réduire ses PV.

- **Passion dévorante :** à chaque tour, la victime subit des dégâts magiques égaux à 10 % du montant de passion accumulé et réduit sa résistance psychique d'un montant = 20% du montant de passion.
- **Débordement passionnel :** lorsque la jauge atteint son seuil, reset la jauge, la victime subit immédiatement des dégâts magiques égaux à 25 % de ce seuil et est charmée pendant 2 tours. Pendant ce temps la cible subit le max de l'effet passion dévorante et peut cumuler de nouveau ce type de dégâts et peut reburst si la cumulation est assez rapide (mais reset juste l'effet de burst sans pouvoir stack). (charme = slow de 50% et avance vers la cible qui a provoqué le charme, silence et désarme (ne peut ni gagner ni dépenser d'AC))

## Compétence 1 — Larme de solitude

Minöa désigne une zone de rayon 70 unités à portée de 224 unités. Après 2 tours, une immense larme s’écrase dans la zone et inflige des dégâts magiques à chaque ennemi touché.

Dégâts par cible : `500 % de l’APT / N²`, où N est le nombre d’unités ennemies touchées.

Les dégâts totaux sont donc égaux à `500 % de l’APT / N` lorsque N est supérieur à zéro. Si aucune cible n’est touchée, aucun dégât n’est infligé.

Coût : 7 AC, 200 AP.

## Compétence 2 — Passion rebelle

Minöa confère un bouclier à elle-même ou à un héros allié actuellement lié par Attraction toxique. Aucun autre allié ne peut être ciblé.

Le bouclier absorbe jusqu’à 400 % de l’APT de Minöa en dégâts magiques ou psychologiques pendant 4 tours.

Tant que le bouclier est actif, les réductions de statistiques hostiles donnent un bonus de génération d’AC à raison de 1 % de génération d’AC supplémentaire pour 2 % de réduction de statistique. le bonus durent tant que le bouclier est en place peut importe la durée desréductions. Les contrôles qui ne constituent pas une réduction de statistique ne sont pas convertis.

À sa disparition, le bouclier explose et inflige 200 % de l’APT de Minöa en dégâts magiques aux ennemis dans un rayon de 56 unités.

Portée : globale, sous réserve des restrictions de ciblage. Coût : 0 AC, 400 AP.

## Compétence 3 — Attraction toxique

Minöa lance une chaîne qui lie les deux premiers héros touchés pendant 4 tours. Si le premier héros touché est un allié, la chaîne ricoche automatiquement vers la cible ennemie actuelle de Minöa si la cible est à moins de 126 unités de l'allié. La chaine inflige 150% APT dégâts magiques aux ennemies touchés.

### Deux héros ennemis

Les deux héros sont relié par une foudre rouge et sont attirés l'un vers l'autre de 28 unités fixe par tour et chaque héro inflige à l'autre des dégâts magiques à la hauteur de (100% APT de Minoa + 50% de son propre APT + 50% de son propre Force + 50% de son propre ATK) / max(distance entre les 2 unité, 1) cet effet dure jusqu'à que l'un des 2 meurt et ne peut pas être purgé. Les 2 héros ennemis liées comptent pour une cible pour le calcul de N pour skill 1.

### Un héros allié et un héros ennemi

Le liens dure 8 tours et le héros allié perd le contrôle de ses actions et se focalise exclusivement sur le héros ennemi lié. Il bénéficie des effets suivants :

- +50 % de bonus de pénétration magique flat de Minoa en pénétration magique et physiques
- le passif de Minoa.
- +50 % de génération d’AC.
- +25 % de vitesse de déplacement.
- Perte de 5 % de ses PV max par tour, pouvant entraîner sa mort et ignorant les résistances.

Le héros ennemi conserve le contrôle de ses actions. Si l’ennemi lié meurt, l’allié récupère 25 % de ses PV manquants, met fin au bulure et garde les bonus jusqu'à la fin de la duréee initial.

Le lien disparaît immédiatement si l’un des deux héros meurt.

### Si uune seule cible est touchée :

inflige juste les dégâts initiaux.

Portée : 196 unités. Coût : 0 AC, 500 AP.
