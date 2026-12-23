# Camps et monstres de jungle

## Fonctionnement partagé des camps

La partie démarre avec quatre camps, un à chaque côté de l'arène et pour chaque moitié d'équipe. Ils restent le long des murs latéraux et se placent à mi-profondeur entre les tourelles intérieure et extérieure de leur côté. Chaque camp choisit indépendamment une rencontre parmi les neuf fiches; le choix est refait au respawn. Le premier spawn est au tour 1; un camp vidé revient après 30 tours. Sa portée de camp et de vision est 170, son rayon visuel 70. Le nombre et l'écart au mur sont définis dans `stats/maps/arena_1.js`; la profondeur est calculée depuis les positions configurées des tourelles.

Un dégât reçu d'une équipe met tout le camp en colère. La colère dure moins de 4 numéros de tour depuis le dernier dégât et s'arrête immédiatement si aucune unité ennemie n'est visible. Les membres partagent l'état du camp mais ont leurs PV/focus/AC individuels, à l'exception de l'Inseparable qui partage un pool de PV. Les unités visées doivent être dans la portée du camp, visibles et compatibles avec les types d'attaque. La priorité se calcule par distance de bord ajustée avec aggro.

Un camp en colère cherche des cibles et se déplace dans son périmètre si elles sont hors de portée; ses attaques utilisent la même file AC que les attaquants actifs de fin de tour. Le type terrestre ou aérien des monstres est conservé depuis leur fiche et respecte `attackTypes` des unités qui les ciblent. Un camp calme efface le focus, régénère 10% des PV max par tour, et les unités mobiles errent jusqu'à 50% du rayon de camp. Une unité contrôlée n'effectue pas son déplacement ni son attaque. Le budget de pathfinding d'un monstre est de 500 ms.

Les monstres apparaissent sans équipe propriétaire. Quand ils infligent des dégâts, les attaques et effets sont enregistrés dans l'historique commun. Les récompenses d'équipe (XP, Ink, AP) vont à l'équipe du héros qui porte le dernier coup. Les buffs personnels vont au héros qui a porté ce coup. Un bonus d'AP du camp crédite le pool commun une seule fois et respecte son plafond.

Les membres originaux déclenchent leur récompense individuelle ou celle de camp. Les membres bonus temporaires de Thousand Notifications peuvent combattre et être tués, mais ne donnent aucune récompense et ne retardent pas la destruction/réapparition du camp. Le dernier membre original tué accorde une récompense de camp au plus une fois, programme le respawn et supprime les lettres bonus encore présentes.

## Rencontres

### Fées itinérantes · Wandering Amnesty et Wandering Catharsis

Deux fées neutres volantes parcourent l'arène sans attaquer ni fuir lorsqu'elles sont frappées. Elles se déplacent uniquement le long de leur ellipse lorsqu'elles ne sont pas immobilisées. Chaque équipe fournit jusqu'à deux sommets : d'abord la tourelle vivante la plus avancée vers le centre dans chaque voie; s'il en manque, les places restantes sont complétées avec les tours vivantes les plus avancées de ce côté, tour du roi comprise. La tour du roi compte donc comme une tour; si la tourelle extérieure d'une voie est détruite, la tourelle intérieure de cette voie la remplace. Tant que chaque côté fournit deux tours, les quatre sommets définissent le quadrilatère et la trajectoire est l'ellipse de plus grande aire inscrite. Si un côté n'a plus qu'une tour vivante, ses deux sommets et ceux de l'autre côté définissent un triangle et son ellipse inscrite de plus grande aire. S'il ne reste que les deux tours du roi, la trajectoire devient une ellipse dont le grand axe relie ces tours et dont la largeur est la distance entre les deux ponts. Lorsque les quatre sommets forment le rectangle initial, l'ellipse est centrée, tangente aux quatre côtés, avec des demi-axes égaux à la moitié de sa largeur et de sa hauteur. La vitesse d'une fée est sa statistique de déplacement, exprimée en distance par tour. À chaque décision, l'angle parcouru sur l'ellipse est calculé pour que l'arc visé corresponde à cette distance; l'angle varie donc selon la position et la taille de l'ellipse. Une destruction de tourelle recalcule la piste et annule l'ancien trajet, mais ne déclenche aucun nouveau déplacement ce tour-ci. À une décision de mouvement ultérieure, une fée hors piste projette sa position au point le plus proche de l'ellipse, puis vise le point situé à une distance de déplacement plus loin dans son sens de rotation; elle ne vise pas le point de projection lui-même. Cliquer une fée affiche sa trajectoire. Chacune a 344,6 PV (les PV du Bouliste niveau 9 divisés par 5), 10 armure et 10 résistance magique.

À la mort d'une fée, l'équipe du dernier coup crée sa zone de récompense à l'emplacement de la fée. Une zone dure 20 tours et a un rayon de 3 cases d'arène. Son nom et sa durée ne sont pas écrits sur l'arène; cliquer précisément sur sa bordure ouvre ses détails dans le panneau d'inspection. Chaque fée réapparaît indépendamment après 20 tours, à la phase opposée de son lieu de mort si l'ovale n'a pas changé; si la destruction de tourelles a changé l'ovale, elle revient au point actuel le plus éloigné de son lieu de mort. Une zone ne déclenche son effet d'entrée qu'une fois par unité alliée pour toute sa durée. Les unités alliées déjà dans la zone lors de sa création déclenchent l'effet à leur première mise à jour. Les effets continus ne touchent que les ennemis présents dans le rayon; plusieurs zones actives se cumulent.

- **Wandering Amnesty · Sanctuary of Forgiveness :** à la première entrée d'une unité alliée, une animation de pulsation bleu-blanc apparaît autour d'elle et retire 2 tours à chacun de ses contrôles déjà actifs; les contrôles d'au plus 2 tours sont dissipés. Cela ne protège pas des contrôles futurs. Les ennemis dans la zone perdent 20 points de pénétration d'armure fixe et 18 de pénétration magique fixe. La pénétration peut devenir négative et augmente alors la résistance effective de la cible.
- **Wandering Catharsis · Festival of Liberation :** à la première entrée d'une unité alliée, elle inflige dans un rayon de 2 cases une explosion animée de dégâts bruts égale à 4% de son coût de déploiement en Ink. Pour un squad, ce coût est divisé par son nombre total d'unités; chacune déclenche donc sa fraction une seule fois par zone. Les unités invoquées héritent du coût de leur propriétaire si elles n'ont pas de coût propre. Les ennemis présents dans la zone ont 15% d'armure et de résistance magique en moins.

Les coefficients, la durée et les rayons sont des valeurs d'équilibrage provisoires centralisées dans les fiches de chaque fée sous `stats/monsters/`.

### Eternal Waiting · A New Start

Un bâtiment immobile, robuste et à portée magique. Ses coups rafraîchissent pendant 2 tours une réduction de 15% du mouvement et de la génération d'AC. Récompense de camp : 100 XP et 100 Ink. Son tueur prépare A New Start pour ce même héros : son prochain déploiement reçoit +30% de vitesse de déplacement pendant 6 tours. Déployer un autre héros ne consomme pas le bonus. Si le déploiement concerné crée un squad, chaque membre reçoit le bonus.

### Thousand Notifications · Peace of Mind

Six unités fragiles volantes à distance. Toutes les dix attaques du camp, une lettre bonus apparaît. Chaque lettre originale tuée rapporte 30 Ink et donne +5 ténacité à son tueur. Les lettres bonus ne donnent pas de récompense.

### Fortified Heart · Open Heart

Un attaquant volant blindé alterne canon physique et impulsion magique. Récompense de camp : 200 XP et 100 AP. Son tueur obtient +15% rayon d'effet de capacité.

### The Insatiable · Selflessness

Une unité à forte résistance magique qui vole 25% des dégâts infligés en soins. Récompense : 100 XP, 50 Ink et 50 AP. À la mort du tueur-bénéficiaire, les héros alliés vivants dans un rayon de 56 reçoivent chacun un soin de 10% des PV maximum du porteur.

### The Four Idealizations · Authenticity

Quatre unités fragiles indépendantes au corps-à-corps. Leurs attaques de base infligent des dégâts bruts. Chaque élimination donne 50 XP, 25 AP et un stack permanent au tueur : +2% ATT, +2% APT et +4% Force, cumulable jusqu'à quatre stacks.

### The Unspoken · Honesty

Une unité rapide de mêlée physique avec pénétration d'armure fixe. La première fois qu'elle passe sous 50% PV, elle devient brièvement inciblable. Récompense : 200 XP. Son tueur reçoit +15 points de pénétration d'armure et de résistance magique.

### The Fading Passion · Commitment

Un attaquant physique à distance avec dégâts de zone. Chaque attaque consécutive perd 15% de dégâts par rapport à la précédente, jusqu'à 25% du dégât initial; cette décroissance est réinitialisée quand le camp se calme. Frapper constamment la même cible augmente la vitesse d'attaque par étapes de 6%, jusqu'à 30%; changer de focus, être contrôlé ou calmer le camp supprime ces stacks. Récompense : 400 XP.

### The Inseparable · Independence

Deux unités volantes mobiles et indépendantes partagent un pool de PV. Elles réduisent les dégâts reçus quand elles sont proches. Chaque attaque peut chaîner une fois vers l'ennemi admissible le plus proche de la cible principale, dans la portée configurée et à dégâts réduits. Une mort supprime les deux unités et donne une seule récompense de camp : 200 XP. Son tueur reçoit +15 armure et résistance magique, doublés si aucun autre héros allié vivant n'est à 120 unités.

### The Ledger of Love · Generosity

Il observe les dépenses d'AP réelles d'une équipe quand un héros se trouve à portée locale, enregistre 25% de la dépense jusqu'à 300 AP sans re-dépenser ces AP, puis ajoute un bonus à sa prochaine attaque et vide la réserve. Récompense : 100 XP et 100 Ink. À sa mort, la réserve restante est créditée une fois au pool d'AP de l'équipe du tueur, dans la limite du plafond.

## Implémentation de référence

Chaque espèce possède une feuille dans `stats/monsters/` et un comportement dans `jungle/minor_monsters/`. L'orchestration/spawn, les récompenses et les dragons sont des domaines distincts sous `jungle/`. Les descriptions orientées joueur des rencontres sont aussi conservées dans `stats/monsters/gameplay.md`.
