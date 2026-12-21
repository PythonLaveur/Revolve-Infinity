# Architecture technique

Le jeu est une application navigateur en modules ES. `index.html` charge `main.js`. Il faut servir les fichiers en HTTP, pas ouvrir la page via `file://`.

## Domaines et source de vérité

- `stats/` contient les valeurs de balance. `stats/constants/global.js` détient les règles globales (draft, taille des équipes/mains, économie); `stats/maps/` contient les constantes propres à une carte; `stats/turrets.js`, `stats/heroes/`, `stats/dragons/` et `stats/monsters/` définissent les feuilles de stats. Les nombres de gameplay ne doivent pas être recopiés dans des résolveurs/UI. Les descriptions de héros se trouvent près de leurs feuilles de stats.
- `assets/` regroupe sprites, icônes et images d'arène.
- `heroes/<id>/main.js` compose le passif et les trois modules de capacité du héros. `passive.js` contient les réactions du passif, jamais une table de branches sur les IDs de capacités. Chaque capacité a un fichier `abilities/<ability_id>.js`, exporté dans `abilities/index.js`. Une capacité avec une mécanique spécifique place ses hooks dans son fichier; une capacité générique n'exporte que son ID et est exécutée par le système commun depuis ses données. Le dispatcher associe un hook à l'ID de la capacité source, indépendamment de l'identité du lanceur, pour qu'une capacité empruntée puisse conserver son comportement. `heroes/registry.js` charge les héros sélectionnés dynamiquement.
- `combat/` héberge unités de combat communes, dégâts, attaques, capacités et effets. Les modules de héros répondent via hooks ciblés; `core/game.js` orchestre les systèmes mais ne devrait pas contenir de mécanique propre à un héros. Le résumé de match et la mise à jour par frame sont aussi dans `core/`.
- `core/player/` regroupe le bruit de visée, les ordres manuels, le déploiement et le HUD. `core/movement/` regroupe le mouvement automatique, le pathfinding et le solveur de collisions.
- `map/` définit la géométrie, les contraintes de terrain, le plateau et le rendu de carte; il ne contient ni commandes joueur ni algorithmes de mouvement.
- `jungle/` orchestre camps, récompenses, fées itinérantes et dragons. Chaque espèce de monstre a une feuille de stats sous `stats/monsters/` et un comportement sous `jungle/minor_monsters/`; les fées réutilisent le mouvement, les collisions, les dégâts et les effets partagés. Le dragon a ses modules séparés sous `jungle/dragons/`. Un comportement unique ne doit pas migrer dans l'orchestrateur partagé.
- `resources/` gère les ressources joueur, pioche, mains et leur interface.
- `academy/` gère les achats et l'application des améliorations; chaque upgrade est un fichier sous `academy/upgrades/`.
- `menu/` possède le menu initial et la draft.
- `rules/` contient la référence jouable complète; `docs/` décrit la structure et les pratiques de développement.

## Règles d'extension

Pour ajouter un héros, créer sa fiche stat, son descriptif, un module de passif et un module pour chacune des trois capacités, puis sa fabrique de comportement. Chaque capacité personnalisée exporte ses hooks depuis son fichier; une capacité générique exporte son ID sans dupliquer le résolveur commun. La logique d'une capacité ne doit pas être cachée dans `passive.js`. Le registre et les catalogues agrégés sont les points d'intégration; les systèmes communs ne doivent pas être modifiés pour une mécanique propre à un héros. Pour ajouter un monstre de jungle, créer sa feuille et son module de comportement puis l'enregistrer dans le catalogue. Voir [ajouter un héros](adding-a-hero.md) et [ajouter un monstre](adding-a-jungle-monster.md).

Les règles d'effets ont trois niveaux : générique (ex. ralentissement), semi-générique (nom/icône propres et lifecycle commun), et entièrement spécifique (résolu par son module propriétaire). Les interactions d'un effet semi-générique avec un héros restent dans le hook de ce héros. Tous les effets affichés ont leur catégorie buff/debuff/other; leurs durées, stacks et métadonnées sont gérés par le système commun quand le comportement est standard.

## Résolution des tours

Le mouvement automatique de début de tour et les attaques automatiques de fin de tour sont des phases distinctes. En résolution de fin de tour, les attaques alternent avec le déplacement automatique restant de l'équipe qui termine. Si le déplacement change au moins une position, une nouvelle passe d'attaque commence afin d'attaquer les cibles devenues accessibles. La boucle s'arrête faute de mouvement ou à 16 passes.

## Tests et contrats

Les tests Node se trouvent dans `tests/`, utilisent `node:test` et couvrent des contrats inter-domaines : règles ressources/draft/Académie, calculs combat/effets, cycle de tour, chargement des comportements, plus tests jungle. `npm test` lance toute la suite. Les tests de non-régression sur un bug gameplay doivent viser le module propriétaire et vérifier l'effet observable, pas une copie de la logique dans un test.

La [référence runtime détaillée](runtime-mechanics.md) explique l'ordre des résolutions partagées, les valeurs par défaut et les frontières entre systèmes. La référence gameplay est dans [`rules/`](../rules/gameplay-reference.md).
