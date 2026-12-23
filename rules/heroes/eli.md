# Eli — interactions techniques

Le kit et ses valeurs lisibles par les joueurs sont décrits dans [`stats/heroes/eli/gameplay.md`](../../stats/heroes/eli/gameplay.md). Cette page garde les cas de résolution difficiles à déduire du kit.

- Une attaque de poupée marque la cible pour le tour global en cours même si son premier impact a été entièrement absorbé par un bouclier. Si un héros ou un grand sbire marqué meurt ensuite pendant ce tour, Eli crée une poupée à sa position de mort.
- Chaque porteuse de Nuée de tourment applique ses propres dégâts périodiques. Les ticks sont suivis par porteuse et par cible; une propagation se déclenche au quatrième tick. À la mort de la porteuse, la nuée cherche une cible dans son rayon de propagation. Les dégâts passent toujours par la résolution partagée.
- Chaque réduction d’armure de Bouclier recyclé est un effet temporisé distinct; plusieurs réductions se composent multiplicativement. Le bouclier associé est calculé d’après l’armure effectivement retirée par cette application.
- Le golem reste un bâtiment pour le ciblage et les collisions, mais `mobileBuilding` lui permet d’utiliser le déplacement commun dans la limite de son ancre. Son seuil de désarmement est cumulé séparément pour chaque attaquant, pas sur les dégâts reçus de toute l’équipe.

Le comportement unique reste dans `heroes/eli/`. Les attaques sans cible, bâtiments mobiles et effets temporisés sont des capacités communes réutilisées par le kit.
