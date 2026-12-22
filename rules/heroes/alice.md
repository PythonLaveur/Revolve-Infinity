# Alice

Alice est une combattante de mêlée terrestre. Ses trois capacités, leurs coûts et paramètres figurent dans [`stats/heroes/alice/gameplay.md`](../../stats/heroes/alice/gameplay.md) et les feuilles de stats voisines.

## Lance et impacts

Alice tient sa lance à un tiers de sa longueur depuis l’extrémité arrière : le tiers postérieur reste derrière elle et les deux tiers avant pointent vers sa cible. À l’arrêt, la pointe dépasse le bord d’Alice d’une distance égale à sa portée d’attaque. Chaque attaque de base joue une poussée de lance de **0,8 seconde** avec de petits éclats de sang et d’étincelles au contact. La Charge de l’aurore réutilise cette animation au premier contact; les éclats deviennent plus intenses à mesure que le momentum d’Alice augmente.

## H.A.I.

À la mort d’un héros allié, Alice marque l’ennemi vivant ayant la plus faible Force comme H.A.I. Cette cible reçoit une priorité ×2,5 pour ses choix de cible et Alice lui inflige 15 % de dégâts de base supplémentaires. Ce bonus se cumule additivement avec son bonus contre les cibles de grande portée d’attaque. Le marqueur utilise l’icône du passif d’Alice. Le Jugement de l’Aube maintient sa cible H.A.I. jusqu’à la fin de la zone.

## Hoovering et charge

La Charge de l’aurore convertit **35 %** de son déplacement en momentum et immunise Alice aux repoussements. Après **2 de ses tours de charge**, elle passe en hoovering; après **4**, elle passe en vol complet. Sa réserve maximale égale son déplacement de base : le momentum peut donc ajouter jusqu’à l’équivalent d’un déplacement normal. La décroissance propre à la charge est calibrée pour atteindre cette réserve à son sixième tour. Son bonus de dégâts atteint aussi l’équivalent d’une attaque de base à ce sixième tour. Le Jugement utilise l’illustration verticale `alice-skill-3-lightning.png` pendant l’impact; la durée d’affichage de la zone reste celle des effets de dégâts partagés.

Le hoovering reste terrestre pour le ciblage. Alice peut alors traverser la rivière sans pont et passer au-dessus des unités de taille inférieure à 0,7. Les bâtiments et unités de taille au moins égale à 0,7 continuent de bloquer son déplacement. Le vol complet utilise les règles aériennes partagées. L’interruption et l’atterrissage de la charge sont gérés par le module de capacité d’Alice; les règles de collisions et de terrain restent communes.

La charge s’arrête si Alice ne voit plus d’ennemi ou subit un contrôle dur. Le silence ne l’interrompt. Elle empale le premier ennemi rencontré sur son déplacement, le déplace selon sa Force, inflige son attaque de base plus un bonus croissant avec la durée de charge (égal à une attaque de base après six tours), puis l’étourdit pendant deux tours et termine la charge.

L’icône d’effet de la charge ouvre un détail indiquant le momentum accumulé, les tours de charge et les dégâts physiques actuels de l’impact. Toutes les unités avec du momentum affichent des traînées orientées à l’opposé de leur vecteur; leur longueur augmente avec sa norme.

## Références techniques

- Comportements : `heroes/alice/`
- Stats et capacités : `stats/heroes/alice/`
- Règle commune de hoovering : [`rules/movement.md`](../movement.md)
- Détails runtime du momentum et du hoovering : [`docs/runtime-mechanics.md`](../../docs/runtime-mechanics.md)
