# La grande Fleur

**ID interne :** `grande_fleur`

**Type :** héroïne bâtiment terrestre, immobile

**Rôle :** contrôle, soutien offensif, anti-tank

**Durée de vie :** 40 tours

La grande Fleur est un bâtiment végétal monumental surmonté d'un prisme flottant. Elle canalise la lumière pour affaiblir progressivement ses ennemis, amplifie les projectiles alliés grâce à ses propriétés optiques et accumule de l'énergie qu'elle peut libérer sous la forme d'une puissante surcharge prismique.

Son attaque de base s'inspire de la Tour de l'Enfer de Clash Royale, mais augmente progressivement le ralentissement de sa cible plutôt que ses dégâts.

## Références de stats

| Statistique        |   Valeur |
| ------------------ | -------: |
| Coût en Ink        |     1000 |
| Vie                |      194 |
| Force              |       10 |
| ATK                |       10 |
| APT                |       30 |
| Mouvement          |        0 |
| Vitesse d'action   |       15 |
| Stockage d'action  |        5 |
| Armure             |       50 |
| Résistance magique |       50 |
| Taux critique      |        0 |
| Dégâts critiques   |        0 |
| Taille             |    6 × 6 |
| Durée de vie       | 40 tours |
| Énergie maximale   |      100 |

## Ressource spéciale — Énergie prismatique

La grande Fleur possède une réserve d'énergie prismatique comprise entre 0 et 100.

Chaque attaque de base réussie lui confère 5 points d'énergie.

L'énergie détermine directement l'intensité des ralentissements appliqués par Arc-en-ciel Radieux.

Chaque point d'énergie correspond à 0,9 % de réduction de la vitesse de déplacement et du regain d'AC des cibles affectées par le rayon.

Toute interruption de la canalisation entraîne la perte immédiate de l'intégralité de l'énergie accumulée.

Surcharge prismique consomme également toute cette énergie.

Il n'existe pas de système de stacks distinct de l'énergie prismatique.

## Attaque de base — Arc-en-ciel Radieux

- Coût : 3 AC.
- Portée : 196 unités.
- Dégâts par attaque : 10 % APT en dégâts magiques.
- Gain d'énergie par attaque réussie : 5.
- Ralentissement par point d'énergie : 0,9 %.
- Ralentissement maximal : 90 %.

La grande Fleur canalise un rayon arc-en-ciel sur une unité ennemie ciblée.

Chaque attaque inflige ses dégâts magiques et augmente l'énergie prismatique de La grande Fleur de 5 points, dans la limite de 100.

La cible subit une réduction de sa vitesse de déplacement et de son regain d'AC proportionnelle à l'énergie actuelle de La grande Fleur.

`Ralentissement (%) = 0,9 × énergie prismatique actuelle`

Le ralentissement est actualisé dynamiquement à chaque variation de l'énergie.

Avec un regain naturel de 15 AC par tour, La grande Fleur peut effectuer cinq attaques par tour et atteindre son maximum d'énergie en quatre tours d'attaque ininterrompue.

### Canalisation

Le rayon reste canalisé sur la cible entre les attaques, y compris pendant le tour de l'adversaire.

Le prisme suit automatiquement les déplacements de la cible.

Le maintien du rayon ne génère ni dégâts ni énergie supplémentaires. Chaque attaque nécessite de payer son coût normal en AC.

La canalisation est interrompue notamment lorsque :

- La cible sort de portée.
- La cible meurt ou devient impossible à cibler.
- La grande Fleur change de cible.
- La grande Fleur subit un effet interrompant sa canalisation.
- La grande Fleur est détruite ou disparaît.

Toute interruption réinitialise immédiatement l'énergie prismatique à zéro et supprime les ralentissements associés au rayon principal et aux rayons secondaires.

## Passif — Radiance aveuglante

La lumière intense du prisme perturbe la précision des compétences ennemies visant les environs de La grande Fleur.

Les skillshots ennemis dont le point de ciblage se situe à l'intérieur de la portée d'attaque de base de La grande Fleur subissent une réduction relative de précision de 50 %.

La vérification s'effectue à partir de la position de ciblage de la souris au moment de la validation du lancement de la compétence.

Le rayon de la zone protégée correspond dynamiquement à la portée d'attaque de base de La grande Fleur.

Un skillshot visant un point extérieur à cette zone n'est pas affecté, même si sa trajectoire traverse ensuite la zone.

### Cumul

Les réductions de précision provenant de plusieurs Grandes Fleurs se cumulent multiplicativement.

Pour N Grandes Fleurs ennemies dont la zone couvre le point de ciblage :

`Précision finale = précision initiale × 0,5^N`

Exemples :

- Une fleur : 50 % de la précision initiale.
- Deux fleurs : 25 % de la précision initiale.
- Trois fleurs : 12,5 % de la précision initiale.

Le passif ne dépend pas de l'énergie prismatique.

## Compétence 1 — Réfraction

- Coût : 200 AP.
- Coût en AC : 0.
- Portée de placement : 210 unités.
- Largeur de la lentille : 84 unités.
- Épaisseur : 14 unités.
- Durée de vie : 10 tours.
- Nombre maximal de lentilles simultanées : illimité.

La grande Fleur déploie une lentille prismatique capable de réfracter les projectiles alliés.

La lentille est un objet de terrain non ciblable et ne peut pas être attaquée.

### Placement

La compétence utilise un ciblage en deux clics :

1. Le premier clic définit le centre de la lentille, dans la portée de placement.
2. Le second clic définit son orientation.

La lentille reste immobile jusqu'à son expiration.

### Réfraction des projectiles

Lorsqu'un projectile allié traverse une lentille, deux copies mineures sont créées au point de traversée.

Le projectile principal poursuit sa trajectoire sans modification et conserve l'intégralité de ses dégâts et de ses effets.

Les deux copies sont déviées respectivement de +10° et de −10° par rapport à la trajectoire du projectile principal.

Chaque copie :

- Inflige 20 % des dégâts du projectile principal.
- Possède la même portée restante que le projectile principal au moment de la réfraction.
- N'applique aucun autre effet du projectile principal.
- Ne peut pas être réfractée à nouveau.

### Interaction entre plusieurs lentilles

Chaque lentille fonctionne indépendamment des autres.

Un même projectile principal peut traverser plusieurs lentilles successives et générer deux nouvelles copies à chaque traversée.

Les copies mineures ne peuvent pas générer d'autres copies.

Une lentille ne peut réfracter qu'une seule fois un même projectile principal.

### Interaction avec Arc-en-ciel Radieux

Lorsque le rayon principal de La grande Fleur traverse une lentille, celle-ci peut émettre jusqu'à deux rayons secondaires.

Contrairement aux projectiles classiques, les rayons secondaires ne suivent pas des angles fixes.

Chaque rayon secondaire cible une unité ennemie valide distincte de la cible principale.

Les deux rayons secondaires d'une même lentille doivent cibler des unités différentes.

#### Sélection des cibles secondaires

Une cible secondaire est valide si :

- Elle est une unité ennemie pouvant être ciblée.
- Elle se situe dans un secteur de ±45° par rapport à la direction du rayon principal traversant la lentille.
- Elle se situe dans la portée résiduelle du rayon à la sortie de la lentille.
- Elle n'est pas la cible du rayon principal.

Les cibles valides sont classées par écart angulaire absolu croissant par rapport à la direction du rayon principal.

Les deux cibles présentant les écarts angulaires les plus faibles sont sélectionnées en priorité.

En cas d'égalité angulaire, la cible la plus proche de la lentille est privilégiée.

#### Portée résiduelle

La portée maximale d'un rayon secondaire à la sortie de la lentille est égale à la portée maximale résiduelle du rayon principal.

`Portée secondaire = portée maximale du rayon principal − distance parcourue jusqu'à la lentille`

La réfraction ne permet donc pas d'étendre artificiellement la portée maximale du rayon.

#### Effets des rayons secondaires

Chaque rayon secondaire :

- Inflige 20 % des dégâts de chaque attaque de base du rayon principal.
- Applique 100 % du ralentissement associé à l'énergie prismatique actuelle.
- Ne génère pas d'énergie supplémentaire.
- Ne nécessite aucune dépense supplémentaire d'AC.

Les ralentissements des rayons secondaires sont immédiatement synchronisés avec l'énergie actuelle de La grande Fleur.

Une cible secondaire nouvellement acquise peut ainsi subir instantanément un ralentissement de 90 % si La grande Fleur possède déjà 100 points d'énergie.

Chaque lentille traversée par le rayon principal effectue indépendamment sa propre sélection de cibles secondaires.

Les rayons secondaires ne peuvent pas être réfractés à nouveau.

Les rayons secondaires disparaissent lorsque leur cible cesse d'être valide, lorsque le rayon principal ne traverse plus la lentille, lorsque la lentille expire ou lorsque la canalisation principale est interrompue.

La disparition d'un rayon secondaire supprime son ralentissement sans réinitialiser l'énergie de La grande Fleur tant que la canalisation principale reste active.

## Compétence 2 — Spray coloré

- Coût : 5 AC et 100 AP.
- Portée de ciblage : 280 unités.
- Longueur du cône : 112 unités.
- Angle total du cône : 45°.
- Durée de la zone : 6 tours.
- Durée du poison : 6 tours, rafraîchissable.
- Durée de Confusion : 6 tours, rafraîchissable.
- Dégâts du poison : 20 % APT par stack et par tour.
- Seuil de Confusion : 3 stacks de poison.

La grande Fleur appelle une libellule qui transporte une boule de pollen prismatique.

Le joueur sélectionne un point dans l'arène ainsi qu'une direction d'explosion.

La libellule survole le champ de bataille et projette la boule de pollen vers le point sélectionné.

À l'impact, la boule éclate et disperse son pollen dans une zone conique de 112 unités de longueur et de 45° d'ouverture, orientée dans la direction choisie.

Le nuage de pollen persiste pendant 6 tours et constitue une zone de poison.

L'explosion initiale n'applique pas directement Confusion.

La libellule sert de vecteur à la compétence et ne demeure pas dans l'arène comme unité contrôlable.

### Poison prismatique

Chaque tour, chaque zone de pollen applique un stack de Poison prismatique à toutes les unités ennemies présentes dans sa zone.

Chaque stack inflige 20 % de l'APT de La grande Fleur en dégâts magiques par tour.

Les dégâts des différents stacks s'additionnent.

`Dégâts magiques par tour = nombre de stacks × 0,2 × APT`

Chaque stack possède une durée de 6 tours.

L'application d'un nouveau stack rafraîchit également à 6 tours la durée de tous les stacks de Poison prismatique déjà présents sur la cible.

Quitter la zone empêche l'acquisition de nouveaux stacks provenant de cette zone, mais ne supprime pas les stacks déjà appliqués.

### Cumul des zones

Plusieurs zones de Spray coloré peuvent coexister et se superposer.

Chaque zone applique indépendamment un stack de poison par tour aux ennemis présents dans sa zone.

Une unité située simultanément dans plusieurs zones accumule donc plusieurs stacks par tour.

Il n'existe pas de plafond spécifique au nombre de stacks de Poison prismatique.

### Déclenchement de Confusion

Lorsqu'une unité atteint au moins 3 stacks de Poison prismatique, elle subit Confusion pendant 6 tours.

Chaque nouvelle application de poison sur une unité possédant au moins 3 stacks applique ou rafraîchit Confusion pour une durée de 6 tours.

Les différentes applications de Confusion ne cumulent pas leur intensité.

### Ordre de résolution

À chaque tick périodique :

1. Identifier les unités présentes dans chaque zone de pollen active.
2. Appliquer tous les nouveaux stacks de poison.
3. Rafraîchir la durée des stacks existants.
4. Appliquer ou rafraîchir Confusion si le seuil de 3 stacks est atteint à la suite d'une application.
5. Résoudre les dégâts périodiques du poison en tenant compte des nouveaux stacks.

## Effet de statut standard — Confusion

Confusion est un effet de statut générique pouvant être utilisé par d'autres héros.

Une unité confuse perd temporairement l'accès aux commandes manuelles de déplacement.

À la place, elle tente automatiquement de se déplacer en suivant une trajectoire en forme de huit.

### Trajectoire

- L'axe longitudinal du huit est aligné avec l'orientation de l'unité au moment de l'application de Confusion.
- Le rayon de chaque boucle correspond à 400 % de la taille de l'unité.
- Le déplacement respecte les contraintes habituelles de mouvement, de collision et de terrain.
- L'unité suit cette trajectoire dans la mesure de ses capacités de déplacement.

### Obstacles

Confusion ne fait appel à aucun système de pathfinding intelligent.

Si la trajectoire rencontre un obstacle, l'unité est directement bloquée.

Elle ne cherche pas à contourner l'obstacle et ne calcule pas de trajectoire alternative.

### Rafraîchissement

Une nouvelle application de Confusion rafraîchit la durée de l'effet existant sans cumuler son intensité.

Le rafraîchissement ne réinitialise pas la trajectoire en cours.

Les autres commandes ne sont pas désactivées par Confusion elle-même.

Lorsque Confusion prend fin, le joueur récupère le contrôle manuel du déplacement de l'unité.

## Compétence 3 — Surcharge prismique

- Coût : 15 AC et 200 AP.
- Portée : 84 unités.
- Type de dégâts : dégâts bruts.
- Dégâts de base : 15 % des PV maximum de la cible.
- Coefficient de ralentissement α : 0,1.
- Coefficient d'énergie β : 0,3.

La grande Fleur concentre toute son énergie prismatique dans son cristal.

Le cristal devient extrêmement lumineux et libère un rayon de lumière blanche sur l'unité ennemie ciblée.

La compétence consomme l'intégralité de l'énergie prismatique accumulée.

Ses dégâts augmentent en fonction :

- De la quantité d'énergie prismatique consommée.
- De la somme des intensités des ralentissements actifs sur la cible.

### Calcul des ralentissements

Chaque source de ralentissement est comptabilisée séparément, indépendamment de la manière dont le moteur combine normalement les ralentissements.

Les ralentissements provenant de La grande Fleur et de sources externes sont pris en compte.

Par exemple, une cible affectée par trois ralentissements de 70 %, 50 % et 80 % possède une somme de ralentissements de 200 points de pourcentage.

Cette somme peut dépasser 100 %.

Les stacks appartenant à une même source sont regroupés en un seul ralentissement correspondant à leur intensité totale.

Lorsqu'un même effet réduit à la fois la vitesse de déplacement et le regain d'AC, il n'est comptabilisé qu'une seule fois.

### Formule de dégâts

Soit :

- E : quantité d'énergie prismatique consommée, comprise entre 0 et 100.
- S : somme des ralentissements exprimée en points de pourcentage.
- H : PV maximum de la cible.

`Dégâts bruts = H × (15 + 0,1 × S + 0,3 × E) / 100`

La compétence ne possède aucun ratio d'ATK ou d'APT.

Chaque point d'énergie consommée ajoute 0,3 % des PV maximum de la cible aux dégâts.

Chaque point de pourcentage de ralentissement actif ajoute 0,1 % des PV maximum de la cible aux dégâts.

Ainsi :

- 100 points d'énergie ajoutent 30 % des PV maximum de la cible aux dégâts.
- 300 points de pourcentage de ralentissement ajoutent également 30 % des PV maximum de la cible aux dégâts.

Il n'existe pas de plafond spécifique au bonus de dégâts provenant des ralentissements.

### Résolution

1. Évaluer la quantité d'énergie actuelle et les ralentissements présents sur la cible.
2. Calculer les dégâts de Surcharge prismique.
3. Consommer l'intégralité de l'énergie prismatique.
4. Infliger les dégâts bruts calculés.

La consommation de l'énergie réinitialise naturellement les ralentissements du rayon principal et de tous ses rayons secondaires à 0 %.

La compétence ne purge pas les ralentissements provenant d'autres sources.

Les autres effets de contrôle et les poisons restent également actifs.

Les dégâts bruts ignorent l'armure et la résistance magique.

## Résolution technique

- Les valeurs d'équilibrage sont déclarées dans `stats.js` et les fiches distinctes de l'attaque de base et des trois compétences.
- La canalisation est conservée entre les tours et s'interrompt dès que sa cible devient invalide ou que La Grande Fleur subit un contrôle dur; elle vide alors l'Énergie prismatique.
- Les rayons secondaires réutilisent le chemin des attaques alliées, infligent seulement une fraction des dégâts et ne déclenchent pas les autres effets de leur attaque.
- Le poison applique son nouveau stack avant de calculer les dégâts périodiques du tick.
- Surcharge prismique lit les ralentissements avant de consommer l'énergie, puis applique des dégâts bruts.
