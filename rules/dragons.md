# Dragon neutre

## Apparition et états

Le dragon apparaît au centre sur l'île après 8 tours de jeu; après sa mort, le prochain apparaît 40 tours plus tard. Il n'apparaît pas pendant la phase d'avertissement de l'effondrement. L'ordre des variantes suit le cycle Terre, Eau, Air, Feu, et le prochain élément est annoncé par le timer. Un spawn et une mort produisent une onde colorée, un message et une secousse visuelle.

Le dragon est terrestre, immobile, taille 2,5, portée 170 depuis son bord. Il a 180 PV et, pour chacune des équipes, une barre de PV de 180 plus un bouclier de 90. Le bouclier n'envoie pas les dégâts excédentaires sur les PV. Il possède un focus distinct par équipe, sélectionne des unités de cette équipe à portée bord-à-bord en priorisant l'aggro et est sélectionnable pour afficher statut, focus et portée. Il est immunisé aux effets, au contrôle, aux dégâts d'effet et aux poussées; il bloque les déploiements et les déplacements comme une structure fixe.

Une équipe qui inflige des dégâts rend le dragon hostile envers elle pendant 6 tours depuis le dernier coup. Les deux équipes sont suivies indépendamment. Il attaque à la fin du tour adverse correspondant, donc il frappe l'équipe qu'il cible après la fin du tour de l'autre équipe. Il régénère 10% de chaque barre de PV tant qu'il n'est pas enragé contre l'équipe correspondante. Si l'avertissement d'effondrement arrive alors qu'il est enragé, le compte à rebours ne démarre qu'après la fin de toute colère ou sa mort. S'il s'enrage pendant l'avertissement, l'effondrement est suspendu jusqu'à ce qu'il se calme ou meure.

## Attaque

L'attaque principale est un projectile physique à portée 170, pour 20 dégâts bruts. Elle inflige aussi des dégâts magiques égaux à 7% des PV actuels de chaque cible. Le primaire reçoit les dégâts physiques complets; les cibles secondaires dans un rayon de base de 28 reçoivent 40% des dégâts physiques fixes. Le composant en pourcentage des PV est également appliqué aux cibles secondaires. Si une attaque de zone touche une unité aérienne, le dragon reçoit 25% de dégâts supplémentaires. Ses résistances de base sont 70 armure et 70 résistance magique.

- **Terre** : +30 armure et +30 résistance magique.
- **Eau** : applique pendant 4 tours -25% vitesse de déplacement et -25% génération d'AC.
- **Air** : 25 pénétration fixe d'armure et de résistance magique.
- **Feu** : +10% dégâts et +25% rayon de zone.

## Récompenses d'équipe

Tuer le dragon rapporte 400 XP d'équipe et des stacks permanents de son élément. Le nombre de stacks obtenus est `1 + nombre de dragons du même élément tués précédemment par l'équipe`. Les compteurs de victimes passées sont par équipe et élément. À chaque complétion d'un ensemble d'au moins un stack de chacun des quatre éléments, l'équipe gagne un stack supplémentaire de chaque élément.

Les buffs actuels par stack sont : Feu +4% dégâts; Air +4% mouvement, doublé sous la portée d'une tourelle ennemie; Eau régénère 1,5% des PV maximum par tour; Terre +5 armure et +5 résistance magique. Les attributs effectifs des unités déjà en jeu sont recalculés à partir des stacks d'équipe; la récupération Eau est appliquée pendant la résolution du tour propriétaire.

Les valeurs sont les données actuelles de `stats/dragons/dragon.js`. Le délai de spawn et la régénération neutre sont dans `stats/maps/arena_1.js`.
