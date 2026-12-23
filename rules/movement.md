# Mouvement, pathfinding et collisions

## Échelle et géométrie

Une case d'arène correspond à 28 unités. Le rayon d'une troupe est `size × 14`; la taille affecte le rayon visuel et collision, la masse règle la poussée. Toutes les distances de portée sont bord-à-bord. Les structures possèdent leurs propres rayons.

## Contraintes de terrain

Le pathfinder traite comme contraintes dures les bords, la rivière, les terrains bloquants, les tourelles/bases et les bâtiments fixes invoqués. Les troupes mobiles sont ignorées pendant le calcul du trajet : elles sont traitées dans la résolution physique qui suit. Une recherche de grille n'ouvre pas artificiellement une case arrondie occupée par une structure; elle rattache plutôt le départ à une case atteignable proche. Les passages trop étroits pour le rayon réel de la troupe restent bloqués.

Le sol ne traverse la rivière que si le centre de l'unité se trouve sur un pont principal ou un petit pont central. Le rayon de collision n'a pas besoin de tenir entièrement dans la largeur du pont. La navigation aérienne ignore les rivières, obstacles de terrain et ralentissements du terrain central; elle reste limitée par les bords et les collisions physiques pertinentes.

Le mode **hoovering** reste terrestre pour le ciblage et pour les attaques qui touchent les unités terrestres. Il permet de traverser la rivière sans pont et de passer au-dessus des unités de taille strictement inférieure à `0.7`. Il ne permet pas de traverser les bâtiments ni les unités de taille `0.7` ou plus. Une unité aérienne de mêlée passe en hoovering pendant deux tours après avoir attaqué une unité terrestre; cela permet à une troupe terrestre de la cibler et de riposter. Le mode aérien complet ignore aussi les collisions avec les unités terrestres; il est distinct du hoovering.

Le mouvement central de l'île/petits ponts est ralenti et pénalisé pour le pathfinding des unités terrestres. Le surcoût guide les routes autour de ce passage lorsqu'une route plus courte en temps existe; il ne s'agit pas d'une interdiction. Pendant le compte à rebours d'effondrement, les troupes terrestres doivent évacuer et le pathfinder cesse de considérer le passage utilisable. Les unités aériennes ignorent le ralentissement, la pénalité et l'engloutissement.

Une capacité peut créer une zone de frontière (`board.boundaryZones`) avec une forme, des participants et des multiplicateurs génériques. Les participants ne peuvent pas sortir ; les autres unités ne peuvent pas y entrer, mais une unité déjà présente peut s'en éloigner. Le même registre applique les modificateurs de dégâts, soins et priorité de cible aux interactions qui traversent la frontière.

## Recherche de chemin

Le pathfinder est une recherche A* sur grille à huit directions, avec heuristique de distance euclidienne, vérification des diagonales et lissage des segments. Le pas de grille s'adapte au rayon; la recherche grossière peut être relancée à résolution fine si elle épuise ses cellules ou ne trouve pas de départ atteignable. Le lissage ne conserve un raccourci que si le segment est libre et que son coût de terrain n'excède pas le chemin de grille initial.

La portée d'attaque peut être évaluée depuis une position candidate. Les unités sans règle spéciale gardent leur portée et leur objectif d'approche habituels. Une capacité peut déclarer une portée maximale de recherche et une position d'attaque préférée; le pathfinder vise d'abord le bord extérieur de la portée préférée, garde la position préférée atteignable la plus éloignée si ce bord est bloqué, puis retombe sur une position d'attaque normale si aucune position préférée n'est atteignable. La compétence The Great Tariff de Trump utilise cette règle pour qu'il cherche à tirer à travers la ligne et reste à distance de sa cible.

Le calcul tient compte du type de mouvement, du rayon, de la portée de l'objectif, des bâtiments et du coût de terrain. Le chemin standard vise la portée d'attaque ou de vision selon l'ordre. Les troupes ne bloquent jamais la recherche. Les objectifs peuvent néanmoins être des unités mobiles, qui seront poussées pendant l'exécution.

Un chemin de héros a 5 secondes de budget, un sbire 1 seconde, et un monstre de jungle 500 ms. Si le budget expire ou qu'aucun chemin n'est trouvé, le mouvement automatique est sauté pour ce cycle et l'erreur est ajoutée aux diagnostics de match. Le budget de mouvement automatique n'est pas consommé par l'échec du pathfinding, afin que le joueur conserve la possibilité de donner un ordre manuel. Ces échecs posent aussi un indicateur de blocage non lié au gameplay sur l'unité; son panneau détaille la cause, la cible et les obstacles mesurés. Une aura rouge signale l'état. Elle disparaît dès qu'un déplacement automatique devient physiquement possible ou qu'un ordre manuel est appliqué.

Chaque diagnostic de mouvement contient le numéro de tour, l'équipe active, l'état de la carte et un instantané de l'unité (position, PV, rayon, type de déplacement, budgets, vitesse, focus, effets, waypoints et règles de collision). Les échecs de recherche incluent aussi la cible et sa distance, la géométrie du but, le pas et les dimensions de grille, les cellules praticables/explorées, le temps restant, les obstacles fixes les plus proches, les troupes voisines ignorées par la recherche, la rivière, les ponts et la phase du terrain central. Les blocages physiques ajoutent la position de départ, la position résolue, le déplacement prévu/réel, le budget dépensé/remboursé, les causes et les contacts encore chevauchés. Une restriction intentionnelle par une zone, comme l’enfermement de Macron dans son hexagone, est enregistrée comme `movement-restrained-by-boundary-zone` et non comme un échec du pathfinder.

## Déplacement volontaire et poussée

Les unités planifient leur mouvement l'une après l'autre. Pendant un début de tour normal, la file traite d'abord les unités terrestres qui évacuent le passage central; puis celles qui ont le plus de mouvement disponible; les égalités vont à l'unité la plus proche du côté adverse, puis à l'ordre initial. Le budget permet de parcourir moins de distance sur l'île ou ses ponts. Pendant l'exécution, les collisions mobiles sont résolues par le solveur de foule global; les obstacles fixes restent des contraintes dures. Seules les unités qui se déplaçaient au début d'une frame peuvent initier une poussée durant cette frame, ce qui empêche une unité immobile de créer une chaîne de poussées spontanée.

Une poussée de contact est volontaire si elle vient du mouvement de l'unité active. Force et masse interviennent dans cette interaction. Les déplacements involontaires imposés aux autres unités ne leur font pas perdre leur focus ni leur ordre. Le déplacement d'une unité peut être raccourci par un obstacle tout en consommant son budget; si le solveur détecte un blocage dur ou dépasse son délai, il ignore le déplacement automatique de cette unité.

La résolution est appliquée séquentiellement par unité, et non en lançant toutes les unités simultanément. Si une troupe A pousse B, la collision peut transmettre le déplacement à C si B entre effectivement en contact avec C; être dans une chaîne de poussée n'autorise pas à pousser des unités séparées par un espace. Le solveur n'annule pas une route automatique simplement parce que la progression vers l'avant est faible : un déplacement latéral causé par les contacts peut faire glisser une unité autour d'un obstacle. Il rembourse et abandonne la route seulement si le déplacement physique total de la frame est négligeable.

## Déplacement manuel et déploiement

Un ordre manuel calcule une trajectoire en contournant les obstacles fixes, sans contourner les troupes mobiles. En se déplaçant, l'unité pousse les unités sur sa trajectoire. Les obstacles peuvent bloquer le trajet et réduire le déplacement réalisé. Si le déplacement fait sortir le focus actuel de portée d'attaque, il reste autorisé lorsqu'une autre cible admissible est à portée d'attaque et de vision à la position d'arrivée; cette cible devient alors le nouveau focus. Sans cible de remplacement à portée, l'ordre est refusé.

Un déplacement de compétence peut demander une phase temporaire sans collision entre troupes mobiles. Pendant cette phase, l'unité traverse les autres troupes sans les pousser et sans être bloquée ni déplacée par elles. Le terrain et les structures fixes restent contraignants. À l'arrêt, le jeu réactive les collisions et lance le solveur de poussée de déploiement avec l'unité comme point d'entrée, afin de résoudre les chevauchements selon les masses et les obstacles; un échec est ajouté aux diagnostics du match.

Un déploiement peut chevaucher une unité mobile, contrairement à un bord, un obstacle fixe ou une zone d'interdiction de tour. Le solveur calcule les déplacements des deux unités selon leurs masses et propage la correction uniquement par contacts réels. Les obstacles bornent les directions réalisables. Le déploiement manuel est annulé si la chaîne n'a pas de solution dans son budget de 3 secondes. Les invocations ont un budget de 1 seconde puis une recherche de position de repli qui ne pousse pas d'autres unités; elles ne sont pas annulées par une invocation impossible.

## Données de référence

Les limites et délais sont dans `stats/maps/arena_1.js`; la géométrie du plateau est assemblée dans `map/board.js`; contraintes et terrain se trouvent dans `map/arena_system.js`; recherche, collisions et ordonnancement sont dans `core/movement/`.
# Obstructions destructibles

Fixed destructible obstacles can declare the teams and movement types they block. Automatic pathing measures a route that ignores the obstacle group against the route around it. Units route around the obstacle when the extra distance is below its `detourThresholdTurns` multiplied by their movement per turn. At or above that threshold, they path into attack range of a blocking segment and the automatic attack phase can target it. Segments remain independently destructible. Allies and movement types excluded by the obstacle's block policy pass through it. A player can also explicitly order an attack against a destructible obstacle.

The crashed ambulance and Trump wall use this shared obstacle behavior. Their geometry participates in terrain path checks and physical collision; automatic target selection leaves them at very low priority unless pathing has selected them as the blocker to destroy.
