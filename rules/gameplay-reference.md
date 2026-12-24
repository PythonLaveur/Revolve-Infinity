# Référence complète des règles

Ce document décrit les règles communes du jeu. Les nombres de balance viennent des feuilles de `stats/` et des constantes de `stats/constants/`; les fiches de héros sont dans `stats/heroes/<id>/gameplay.md`, les monstres dans `stats/monsters/gameplay.md` et le dragon dans `stats/dragons/gameplay.md`. Si cette référence et une feuille de stats divergent, la feuille de stats active fait foi pour les nombres. Les détails d'implémentation sont dans `docs/`.

## Démarrage, draft et équipes

Le jeu démarre sur le menu de mode : Draft ou All Random. La draft utilise les héros de la pool et procède dans cet ordre : Red bannit 1, Blue bannit 2, Red bannit 1, Blue choisit 1, Red 2, Blue 2, Red 2, Blue 2, Red 2, Blue 2, Red 1. Chaque décision dure 15 secondes. Si le temps expire, le premier héros encore disponible est choisi automatiquement. Un héros banni est retiré pour les deux équipes; un héros choisi ne peut pas être choisi par l'autre équipe.

Chaque équipe reçoit sept héros uniques. Un pick ajoute la carte du héros à son deck de héros et ses compétences à son deck de compétences. Il n'y a pas de construction de deck après le pick. Le mode All Random mélange toute la pool et donne sept héros différents à chaque équipe.

## Arène, orientation et victoire

Blue est l'équipe 0, Red l'équipe 1. Les joueurs alternent leurs tours. Les deux équipes partagent l'orientation de l'arène. Détruire la base adverse termine la partie et donne la victoire; détruire une tourelle adverse ajoute un point au score.

La taille de l'arène, les rives, les ponts, les tours, les camps, les dimensions du danger central et leurs positions viennent de `stats/maps/arena_1.js`. La grille de référence fait 28 unités par case. Une taille d'unité de 1 représente un rayon de collision de 14 unités. La rivière est infranchissable au sol sauf sur les ponts; le centre de l'unité doit être sur un pont pour le traverser. Une fiche peut déclarer `riverTraversal` pour autoriser une unité terrestre à traverser l'eau sans modifier son type de ciblage. Les unités aériennes ignorent la rivière et les terrains lents/bloquants, mais pas les limites de l'arène ni les collisions avec les cibles aériennes pertinentes.

Unité et bâtiment peuvent être sélectionnés pour consulter leurs statistiques et leur focus. Seuls les héros contrôlables ont les commandes manuelles de déplacement et d'attaque; les bâtiments n'ont pas de commande Move.

## Déploiement

Le joueur sélectionne une carte de héros puis place l'unité dans l'arène. Un aperçu montre l'image du héros et la validité du point demandé. Le bruit de visée s'applique également au placement. Le déploiement est rejeté si le cercle de collision réel dépasse le bord de l'arène, entre dans un terrain interdit, chevauche un bâtiment fixe ou se trouve dans la zone d'interdiction d'une tourelle adverse. Un dragon neutre vivant interdit aussi le chevauchement. Chaque unité déployée reçoit un effet standard de stun de déploiement; sa durée utilise le système commun de contrôles, de ténacité et d'expiration.

Un chevauchement avec des unités mobiles est permis. Avant de consommer la carte ou l'Ink, le jeu planifie la résolution de la chaîne de poussées. Les deux unités du contact peuvent bouger; leur déplacement est pondéré par leurs masses (l'unité plus lourde bouge moins). Les obstacles fixes bornent le déplacement. Une solution doit exister dans le budget de 3 secondes; sinon le placement est annulé sans dépense. Les positions proposées sont testées puis appliquées ensemble.

Une invocation automatique ne peut pas être annulée par un placement impossible : après une tentative de poussée de 1 seconde, le jeu cherche une position voisine sans pousser d'autres unités, pour 1 seconde, puis utilise une position de repli après trois échecs initiaux. Les règles exactes restent centralisées dans `core/player/deployment.js`.

## Ordres manuels et victoire par abandon

Seules les unités de l'équipe active peuvent recevoir des ordres manuels. Les sbires, clones, drones, unités enfouies et bâtiments n'acceptent pas les mêmes ordres de contrôle qu'un héros standard. Move demande une destination, dépense le budget de mouvement disponible, s'arrête sur la route si le terrain ou un obstacle bloque le segment et peut pousser les unités mobiles rencontrées. Le déplacement manuel est refusé si l'unité est déjà en animation, confuse, ou si le mouvement emporte un focus existant hors de portée d'attaque. Pendant l'avertissement de l'île, une troupe terrestre qui n'est pas déjà en évacuation ne peut pas recevoir d'ordre qui la fait entrer sur le passage central.

Attack ne s'active que si le héros a une cible admissible à portée, assez d'AC et n'est pas neutralisé par un effet qui l'empêche d'agir. L'ordre manuel ne contourne pas les filtres de cible, les préférences de cible, le type d'attaque ou la portée. Les compétences exigent une carte de compétence dans la main, le héros correspondant sur le terrain, assez d'AP et d'AC, et un ciblage valide selon la capacité. Les restrictions de dépense et validations propres aux capacités sont détaillées dans [les règles de combat](combat.md).

Surrender ouvre une confirmation. La confirmation met immédiatement fin à la partie et accorde la victoire à l'équipe adverse; annuler ferme la confirmation sans changer le match.

## Ressources, cartes et mains

Chaque joueur commence avec 1200 Ink et 200 AP. Au début de son tour, il reçoit 100 Ink et 100 AP; les deux ressources sont plafonnées à 2000. L'Ink paie le déploiement des héros. L'AP paie les capacités, l'ajustement de Hunting Strategy et certaines actions.

Les mains et decks sont séparés : 3 cartes de héros sur 7 et 9 cartes de compétence sur 21. La prochaine carte de chaque deck est visible. Quand une carte est jouée, elle est remplacée par la prochaine carte avant que la carte utilisée soit remise au fond de son deck. Un deck est mélangé lors de sa création; il n'est pas remélangé à chaque cycle. La pioche s'arrête si le deck est vide.

Le joueur peut payer 100 AP ou 100 Ink pour défausser jusqu'à 3 compétences sélectionnées et les remplacer. Cette action ne touche pas la main de héros. Elle échoue si le joueur n'a pas la ressource ou si aucune carte valide n'est choisie. Une compétence est indisponible si son héros n'est pas sur le terrain; ses informations restent consultables.

Hunting Strategy vaut initialement 1 et va de 0 à 2 par pas de 0,5. Chaque pas coûte 25 AP. À 0, une unité perd immédiatement un focus sur un monstre neutre et cesse de considérer les monstres neutres comme cibles. À 1, elle peut les traiter comme les autres cibles. À 2, elle recherche prioritairement le monstre neutre visible le plus proche après ajustement par l'aggro et peut remplacer un focus existant. Cette préférence ne change pas la portée de vision réelle.

L'expérience d'équipe a une jauge plafonnée à 2000. Elle sert à l'Académie. La barre d'expérience est propre à chaque équipe.

## Académie

Un héros commence au niveau 1. Acheter une amélioration lui donne un niveau supplémentaire, jusqu'au niveau 5. Les coûts successifs des niveaux 1→2, 2→3, 3→4 et 4→5 sont 600, 780, 960 et 1200 XP. Une amélioration ne peut être achetée qu'une fois pour un héros; le héros doit appartenir au deck de son équipe. Les améliorations achetées s'appliquent aux futurs déploiements, pas aux unités déjà présentes sur le terrain.

Les bonus de stats d'Académie s'additionnent entre améliorations. Les passifs dérivés lisent tous le même instantané de stats avant leurs propres changements; ils ne se chaînent donc pas. Les effets temporaires se combinent ensuite selon leurs groupes de modificateurs : les stacks d'un même groupe s'additionnent, les groupes distincts se multiplient. Les bonus d'équipe du dragon s'appliquent au-dessus des stats d'Académie; les effets temporaires se combinent selon leurs groupes. Les trois améliorations disponibles et leurs effets sont dans `academy/upgrades/`.

## AC et séquence de résolution

L'AC est la ressource d'action individuelle. Les héros, sbires, monstres de jungle et tourelles utilisent le même mécanisme d'AC et les attaques de base des unités ont un coût d'AC. La valeur de scaling de base des monstres et sbires est normalement dérivée de leur coût d'attaque divisé par 10. Les structures accumulent leur AC et tirent à la fin du tour de leur équipe. Les bâtiments invoqués ne font pas d'attaques automatiques, sauf comportement dédié. Le dragon garde sa résolution neutre propre.

Au début de tour, les déplacements automatiques sont préparés et exécutés. À la fin du tour, les attaques automatiques disponibles sont résolues par passes : une unité peut attaquer une fois pendant une passe, puis une nouvelle passe commence si des acteurs ont encore l'AC nécessaire. À chaque passe, l'ordre va de l'attaquant qui gardera le plus d'AC après son attaque vers le moins; l'ordre initial tranche les égalités. Les héros, les monstres enragés et les structures de l'équipe active partagent ce classement; les tourelles n'ont pas de priorité fixe.

Après une passe d'attaques, les unités encore mobiles et disposant de mouvement avancent. Si une unité a changé de position, une nouvelle passe d'attaques suit, puis le cycle peut recommencer. Le cycle s'arrête sans mouvement utile ou après 16 itérations. Ensuite se résolvent les attaques des structures et camps, zones, effets à durée, dégâts différés, bâtiments et morts; l'équipe change, les ressources et budgets de la prochaine équipe sont préparés, puis son mouvement de début de tour est exécuté.

Les unités fraîchement déployées sont étourdies jusqu'au prochain début de tour de leur équipe et ne peuvent pas agir pendant cet état. La gestion précise de l'AC à la perte ou à la reprise du focus appartient aux stats et règles de l'unité.

Les unités peuvent définir une action de base sans cible pour déclencher un effet ou une ressource tout en conservant une portée nominale de focus. Les effets communs comprennent la conversion temporaire du type de dégâts, les réductions d'armure en pourcentage et le désarmement. Un bâtiment marqué `mobileBuilding` reste traité comme bâtiment pour les cibles et les collisions, mais il peut planifier son déplacement propre. Les interactions d'Eli sont détaillées dans [les règles spécifiques d'Eli](heroes/eli.md).

## Énergie des unités

Une unité dont les stats déclarent `usesEnergy` a une réserve plafonnée à 100 et une barre bleue au-dessus de ses PV. Un point d'énergie représente une valeur d'équilibrage de 2 AP ou 2 Ink. Le gain, la perte hostile, la consommation et la décroissance passent par le système commun. Une génération réinitialise le délai d'inactivité; après deux tours complets sans génération, l'unité perd 10 énergie à chaque fin de tour. Une consommation par une compétence n'est pas une perte hostile et ne compte pas comme une génération.

La barre s'anime. Les nombres de gain ont un bref rebond cyan, les consommations montent verticalement et les pertes suivent une trajectoire parabolique. Les valeurs sont centralisées dans `stats/constants/global.js`.

## Cibles, portée et statistiques communes

Les portées d'attaque et de vision se mesurent depuis le bord des unités. Entre deux entités, on soustrait leurs deux rayons à la distance entre leurs centres; pour une cible ponctuelle, on soustrait le rayon de l'attaquant. `size` est explicite dans les fiches, y compris quand il vaut 1. `mass` est distinct de `size`.

La sélection de cible compare la distance divisée par l'aggro de la cible. Une aggro supérieure améliore sa priorité sans modifier la vision, la portée d'attaque ni l'éligibilité. La préférence de cible (`any`, `building`, `units`) s'applique quand une cible admissible de cette catégorie est visible; à défaut, le choix générique reste possible. Les soins aux alliés ne ciblent que les alliés blessés admissibles.

Les valeurs de base d'armure et de résistance magique sont diminuées d'abord par la pénétration fixe, puis par la pénétration en pourcentage, chacune bornée pour ne pas rendre la résistance négative. Les dégâts après résistance valent `dégâts bruts × 100 / (100 + résistance effective)`. Les dégâts bruts ignorent les résistances. Les boucliers absorbent les dégâts avant les PV; certaines unités (dont le dragon) maintiennent des barres séparées par équipe. Les soins ne peuvent pas dépasser les PV maximum.

Les attaques de base peuvent critiquer selon le profil de l'attaquant; les capacités ne critiquent pas par défaut. Le taux de critique par défaut est 0. Le dégât critique par défaut est 150%; chaque point de `criticalDamage` ajoute un point de pourcentage (50 signifie un critique à 200%).

Chaque unité doit déclarer un `attackStyle` : `melee`, `ranged` ou `none`. `movementType` détermine les contraintes de terrain et les types que certaines attaques peuvent toucher. Les statistiques non spécifiées par une fiche reçoivent uniquement les valeurs par défaut de `Troop`; la valeur de balance recommandée reste d'écrire explicitement les valeurs importantes dans les stats.

Certaines compétences déclenchées par unité ou par source utilisent un poids d'effet au lieu d'un comptage brut. Les héros et le dragon comptent pour 1. Chaque sbire porte `minionSize` dans ses stats : un grand sbire compte pour 0,4 et un petit pour 0,2. Les ninjas sont petits; les monstres de jungle sont grands, sauf les Lettres et les Quatre Idéalisations, qui sont petits. Les bâtiments invoqués de Reby et ses gardes sont grands; ses soldats et drones sont petits. Cette pondération ne modifie que les mécaniques qui la demandent explicitement; elle ne réduit pas automatiquement leurs dégâts ni leur masse. Les poids sont dans `stats/constants/global.js`.

## Capacités et précision

Les capacités spécifient leur coût en Ink/AP, leur coût AC, leur portée, leur type de ciblage et leurs coefficients dans les données de capacité. Les cibles peuvent être soi, une unité, une zone, une direction, une ligne ou un arc selon la capacité. Les attaques de zone peuvent viser une zone sans unité valide. Les capacités directes peuvent viser les structures si la cible les accepte; les dégâts aux structures utilisent le multiplicateur de la capacité (valeur par défaut de 50% lorsqu'aucun autre multiplicateur n'est configuré).

La précision des capacités dirigées/zonées perturbe la position perçue de la souris. L'écart est sinusoïdal sur X et Y, sa fréquence suit le processus aléatoire mean-reverting configuré, et son amplitude est proportionnelle à la distance, inversement proportionnelle à la précision, puis décroît dans le temps. Le placement utilise une distance virtuelle fixe de 140 unités. Les constantes se trouvent dans `stats/maps/arena_1.js`.

Pendant la visée, un petit réticule circulaire marque le point bruité réellement utilisé au lancement, et non le pointeur brut. Pour une capacité en deux clics, le premier point bruité reste visible comme repère fixe tandis que le réticule du second point continue d'osciller. Les prévisualisations de rayon dont la taille dépend du point visé (par exemple Danse tornade de Claire) suivent aussi ce point bruité avant validation.

## Effets, durée et empilement

Chaque effet possède une catégorie `buff`, `debuff` ou `other`. Les effets génériques utilisent le cycle partagé de `combat/effects/`; les effets semi-génériques gardent une icône et un nom propres mais sont appliqués par ce système; les réactions très spécifiques restent dans le module du héros ou du monstre. Les contrôles d'immunité sont appliqués avant l'ajout d'un effet.

La ténacité réduit la durée des effets négatifs par `durée / (1 + ténacité / 100)`. Les fractions sont arrondies aléatoirement de façon à conserver la durée moyenne. L'optimisme prolonge de la même façon les buffs. Un effet avec `refreshOnly` rafraîchit sa durée sans ajouter de stacks. Des applications ne s'empilent ou ne se rafraîchissent que si elles ont le même ID, la même durée restante et les mêmes caractéristiques, y compris leurs valeurs numériques; sinon, elles restent des effets indépendants. Les stacks supérieurs à 1 sont affichés sur l'icône de l'effet. Pour les statistiques, les stacks d'un même `modifierKey`/ID/type ajoutent leurs bonus, puis les groupes distincts multiplient leurs multiplicateurs. Le momentum générique persiste sous contrôle et son déplacement involontaire au début du tour reste actif même si l'unité est étourdie.

## Monstres neutres et danger central

Les quatre camps de jungle apparaissent avec une rencontre tirée aléatoirement; chaque camp choisit à nouveau son espèce au respawn. Ils sont placés le long des murs, à mi-profondeur entre les tourelles intérieure et extérieure de chaque côté. Les neuf rencontres et leurs récompenses sont détaillées dans [les règles de jungle](jungle.md). Le camp entier devient hostile lorsqu'un de ses membres originaux reçoit des dégâts d'une équipe. Les monstres ciblent les unités visibles dans leur rayon de camp, attaquent en fin de tour de l'équipe visée, se déplacent et régénèrent quand ils sont calmes. La colère cesse quand aucun ennemi n'est visible, ou après expiration de sa fenêtre.

Le dragon apparaît au centre après son délai de spawn, possède une barre de PV et de bouclier indépendante par équipe et un focus séparé par équipe. Il s'énerve contre une équipe qui l'a blessé pendant la fenêtre d'anger et frappe cette équipe à la fin du tour adverse correspondant. Il régénère ses barres quand il est calme. Les quatre variantes, récompenses, buffs permanents, stacks et respawn sont dans [les règles du dragon](dragons.md) et ses feuilles de stats.

Pendant la phase d'avertissement de l'île, les unités terrestres évacuent le passage central; le pathfinder ne traite plus l'île et ses petits ponts comme des chemins utilisables. Quand le compte à rebours expire, le vortex engloutit les unités terrestres présentes, l'île, ses petits ponts et le dragon. Les unités aériennes ne sont ni ralenties, ni pénalisées par ce terrain, ni englouties. Un dragon enragé retarde le début ou la fin de l'effondrement jusqu'à son apaisement ou sa mort.

## Historique et fin de partie

Les dégâts, soins, réductions, éliminations, applications d'effets et déploiements sont consignés dans un historique commun. Des fonctions standard donnent le principal donneur de dégâts subi et les dégâts récents reçus par les alliés dans un rayon. Le résumé agrège les statistiques par entité; les invocations et clones contribuent aux événements mais ne comptent pas dans les sept héros du deck. Les diagnostics de déplacement sont conservés séparément et exportés à côté du résumé de match.

Pour l'ordre précis des appels, des effets différés et des callbacks d'unités, voir la [référence technique des mécaniques runtime](../docs/runtime-mechanics.md). Les descriptions des héros et leur comportement unique sont indexés dans [`stats/heroes/README.md`](../stats/heroes/README.md).

## Source et index

- [Draft](draft.md) · [Combat et effets](combat.md) · [Mouvement et carte](movement.md)
- [Ressources et Académie](resources-and-academy.md) · [Jungle](jungle.md) · [Dragon neutre](dragons.md)
- [Règles techniques spécifiques aux héros](heroes/README.md)
- Constantes globales : `stats/constants/global.js`; constantes de carte : `stats/maps/arena_1.js`.
