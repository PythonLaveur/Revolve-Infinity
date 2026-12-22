# Claire, fille de l’air

Claire est une mage à distance dont les explosions physiques touchent une zone autour de leur cible. Sa portée, son rayon d’explosion et ses rebonds lui permettent de frapper des groupes d’ennemis.

## Attaque de base — Explosion de baudruche

Claire lance une attaque à distance coûtant 13 AC. Elle inflige des dégâts physiques égaux à 130 % de son APT et éclate dans un rayon de 42 unités autour de la cible. Elle peut toucher les unités terrestres et aériennes. Sa portée est de 154 unités, mesurée depuis le bord de Claire.

## Passif — Vent arrière

Les bonus temporaires positifs reçus par Claire sont 20 % plus puissants. Cette amplification porte sur leur valeur numérique, pas sur leur durée. Les bonus qui changent une statistique par multiplicateur voient leur partie supérieure à 1 amplifiée; les boucliers et bonus défensifs positifs sont aussi amplifiés. Les malus ne le sont pas.

Claire gagne en plus une distance de déplacement par segment orienté vers le camp ennemi, égale à `1 + 2,5 % de son APT`. Un allié touché par l’explosion d’une attaque de base pendant Surpression reçoit Vent arrière pendant la durée restante de Surpression. Cet allié obtient la même distance de déplacement supplémentaire lorsqu’il se déplace sous la portée d’une tourelle ennemie.

## Compétence 1 — Surpression

Coûte **200 AP** et aucun AC, valeur ajoutée pour compléter le brouillon. Pendant 8 tours, le rayon d’explosion de l’attaque de base augmente de 25 % et ses dégâts de 10 %. Vent arrière amplifie ces deux bonus sur Claire : ils deviennent respectivement +30 % de rayon et +12 % de dégâts. Les alliés pris dans les explosions de Claire reçoivent aussi Vent arrière pour la durée restante de Surpression.

## Compétence 2 — Danse tornade

Coûte **100 AP et 0 AC** à l’activation. Le premier clic définit le rayon initial, jusqu’à 154 unités. Le second clic, placé d’un côté ou de l’autre du rayon initial, définit le sens horaire ou antihoraire. Ce sens ne peut plus être modifié pendant cette activation.

Deux tornades opposées tournent de 90° en 2 secondes à la fin de chaque tour de Claire. L’angle parcouru et la vitesse d’animation sont multipliés par son multiplicateur de regain d’AC courant : un bonus de +30 % fait parcourir 117° sur les mêmes deux secondes. Leur passage inflige des dégâts physiques égaux à 50 % de son APT aux ennemis rencontrés dans une bande de 42 unités centrée sur le cercle. Elles déplacent les cibles touchées tangentiellement dans le sens de rotation, sur une distance égale à l’APT avant la résistance de masse. Cet effet de déplacement est un repoussement standard.

L’activation ajoute deux actions violettes gratuites : **Désactiver les tornades** et **Changer le rayon des tornades**. En sélectionnant l’action de changement, le joueur prévisualise sur l’arène le nouvel anneau à l’emplacement visé. Le rayon peut être modifié de **42 unités au maximum** par utilisation; l’action de changement est réactivable une fois tous les **2 tours globaux** et ne modifie jamais le sens de rotation. L’entretien de **50 AP** est payé automatiquement à la fin de chaque tour de Claire, soit tous les deux tours globaux; faute d’AP, la compétence s’arrête avant sa rotation. Claire est ralentie de 30 % tant que la danse reste active.

## Compétence 3 — Éclats en série

Coûte **600 AP et 15 AC**. Claire lance un gros ballon dans une direction, jusqu’à 140 unités. Il explose au premier ennemi rencontré ou à la fin de sa trajectoire, dans un rayon de 70 unités.

Chaque cible touchée par cette explosion, sauf la cible initiale, peut recevoir un ballon moyen. Claire en choisit jusqu’à trois, selon la distance ajustée par leur aggro. Chaque explosion s’affiche en cercle semi-transparent, commence à 12 % de son rayon final puis grandit jusqu’à ce rayon sur 0,2 seconde. Elle reste visible pendant 0,75 seconde au total. Les projectiles de la génération suivante partent après la disparition de l’explosion. Les dégâts de tous les ballons sont mis en attente jusqu’à la fin de toutes les générations et de leurs effets visuels, puis appliqués; une cible éliminée ne peut donc pas interrompre la chaîne. Le ballon initial utilise la vitesse standard de 140 unités/s; les ballons secondaire et tertiaire voyagent à 56 unités d’arène par seconde. Un ballon moyen explose à destination dans un rayon de 56 unités; chaque cible qu’il touche peut ensuite recevoir un petit ballon, jusqu’à trois par explosion. Un petit ballon explose à destination dans un rayon de 42 unités. Chaque ballon inflige des dégâts physiques égaux à 100 % de l’APT de Claire. Le brouillon ne précisait pas ce ratio : 100 % est une valeur provisoire explicite.

Pour une même cible, chaque explosion supplémentaire de la même génération inflige 30 % de dégâts en moins que la précédente, de façon multiplicative. Les bâtiments subissent 60 % de dégâts en moins.

## Valeurs provisoires

Le brouillon ne donnait pas de coût pour Surpression ni de coefficient de dégâts pour les ballons : les valeurs ci-dessus sont des choix d’équilibrage initiaux dans les fiches de stats. « AP » dans la formule de Vent arrière est interprété comme APT, la puissance magique de Claire.
