# Emmanuel Macron

**Rôle :** assassin polyvalent à moyenne portée, orienté dégâts physiques et magiques. Son énergie, appelée **Popularité**, renforce sa pénétration et alimente ses décisions à haut risque.

## Passif — Élysée-moi

La Popularité est l’énergie de Macron, plafonnée à 100. Chaque point lui accorde 0,4 de pénétration d’armure et de résistance magique fixe.

Macron gagne de la Popularité lorsqu’il reçoit des soins ou un buff allié (+10), lorsqu’il élimine un ennemi (+15, avec un gain réduit contre les sbires) et au début du tour si ses PV dépassent 50 % (+3). Il en perd lorsqu’il subit des dégâts (−3), un effet négatif (−10) ou qu’il commence son tour sous 50 % de PV (−3). Comme les autres unités à énergie, il perd 10 énergie par tour après deux tours sans en générer.

## Attaque de base — En même temps

Macron tire simultanément deux projectiles, sans dépenser de Popularité :

- **Réforme économique** inflige des dégâts physiques basés sur l’ATT et vise le champion ennemi à portée ayant l’ATT la plus élevée.
- **Réforme sociétale** inflige des dégâts magiques basés sur l’APT et vise le champion ennemi à portée ayant l’APT la plus élevée.

Ces choix sont indépendants du focus de Macron. Si le même champion est le meilleur choix pour les deux projectiles, ils convergent sur lui.
Chaque projectile qui touche vole à sa cible 15 % de la statistique utilisée par ce projectile (ATT pour le projectile physique, APT pour le projectile magique). Macron gagne le montant volé comme bonus plat et la cible perd le même montant pendant 2 tours. Chaque coup renouvelle son propre vol ; deux impacts successifs peuvent donc créer des effets séparés.
Le projectile physique rouge part de la main gauche et le projectile magique bleu de la main droite. Leurs trajectoires ont une légère courbe opposée. Dans l’arène de **Barrage républicain**, chaque attaque de base devient une séquence de trois projectiles rouge, bleu, rouge, espacés de 0,1 seconde. Chaque tir garde son scaling de 40 % sur l’ATT ou l’APT et ne vole que 40 % de la quantité habituelle (soit 6 % de la statistique visée). Cliquer sur un effet de vol affiche la quantité exacte transférée.

## Compétence 1 — Je traverse la rue / Je trouve un boulot

Cette compétence s’utilise en deux activations.

1. **Je traverse la rue :** Macron effectue un dash directionnel de **140 unités**, traverse les unités et les obstacles du terrain sans les pousser ni être bloqué ou déplacé par eux, et reste dans les limites de l’arène. L’indicateur de visée s’arrête à la même distance que le dash. À l’arrivée, s’il se trouve dans un obstacle, il est placé sur le sol valide le plus proche. Il laisse un passage piéton semi-transparent sur son trajet pendant 6 tours.
2. **Je trouve un boulot :** Macron peut ensuite foncer directement sur un champion ennemi ciblé à portée, en traversant unités et obstacles du terrain. La portée de la compétence s’applique, sans exigence de chemin libre ni de portée d’attaque de base. Il inflige d’importants dégâts physiques, lui accorde 30 % de vitesse d’attaque (sous forme de régénération d’AC) pendant 6 tours et invoque une mallette 7 unités derrière lui, mesurées entre les bords de collision. La mallette a un rayon de collision de 7 et une masse de 0,2 : les déplacements physiques peuvent la repousser, mais les attaques ne peuvent pas la cibler. Un autre héros allié placé sur le passage piéton peut sélectionner la mallette pour dasher jusqu’à elle, également à travers les unités et les obstacles. Si l’un des dashs se termine dans un obstacle, l’unité rejoint le sol valide le plus proche. Le dash allié n’inflige pas de dégâts ; le héros reçoit le bonus de régénération d’AC à son arrivée.

## Compétence 2 — Quoi qu’il en coûte

À l’activation, Macron récupère instantanément 40 % de ses PV max, gagne 20 Popularité et obtient 40 % de vitesse de déplacement ainsi que du vol de vie pendant 8 tours. En contrepartie, il subit un effet de dégâts sur la durée égal à 8 % de ses PV max par tour. Les dégâts cumulés de cet effet dépassent les PV rendus à l’activation : Macron doit attaquer pour profiter du vol de vie et compenser le coût de la compétence.

Pendant cette compétence, Macron peut utiliser une seconde activation : **49.3**. Il dissipe ses effets négatifs, dépense toute sa Popularité, récupère 0,25 % de ses PV max par point dépensé et augmente son bonus de vol de vie de 1 % par point dépensé. Pour le reste de la durée de *Quoi qu’il en coûte*, les soins et boucliers reçus de ses alliés sont réduits de 50 %. Macron conserve la pénétration accordée par sa Popularité juste avant de la dépenser, augmentée de 50 %.

## Compétence 3 — Barrage républicain

Macron choisit un champion ennemi à portée et lui saute directement dessus, même si des unités ou des obstacles se trouvent sur le trajet. La compétence n’exige ni chemin libre ni portée d’attaque de base. À l’impact, toutes les autres unités mobiles dans l’hexagone sont repoussées jusqu’à son bord, sans pondération par leur masse. Les bâtiments et unités explicitement immobiles ne bougent pas. Macron et sa cible restent enfermés dans l’arène républicaine hexagonale pendant 6 tours. La diagonale de l’hexagone mesure 160 unités.

Macron et sa cible sont enfermés dans l’arène : la cible ne peut pas en sortir et les autres unités ne peuvent pas y entrer. Les dégâts et les soins provenant de l’extérieur sont réduits de 50 %; leur priorité est également divisée par deux pour les unités extérieures. Dans l’arène, Macron garde le focus sur sa cible et ses trois projectiles d’attaque de base convergent sur elle.

Après la brève fenêtre d’intouchabilité nécessaire au changement de focus, Macron redevient ciblable. L’arène disparaît après 6 tours ou dès que Macron ou sa cible meurt.
