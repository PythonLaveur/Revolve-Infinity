# Camps et monstres de jungle

## Fonctionnement partagé des camps

La partie démarre avec huit camps répartis près des côtés de l'arène. Chaque camp choisit indépendamment une rencontre parmi les neuf fiches; le choix est refait au respawn. Le premier spawn est au tour 1; un camp vidé revient après 30 tours. Sa portée de camp et de vision est 170, son rayon visuel 70. Les positions et valeurs sont dans `stats/maps/arena_1.js`.

Un dégât reçu d'une équipe met tout le camp en colère. La colère dure moins de 4 numéros de tour depuis le dernier dégât et s'arrête immédiatement si aucune unité ennemie n'est visible. Les membres partagent l'état du camp mais ont leurs PV/focus/AC individuels, à l'exception de l'Inseparable qui partage un pool de PV. Les unités visées doivent être dans la portée du camp, visibles et compatibles avec les types d'attaque. La priorité se calcule par distance de bord ajustée avec aggro.

Un camp en colère cherche des cibles et se déplace dans son périmètre si elles sont hors de portée; ses attaques utilisent la même file AC que les attaquants actifs de fin de tour. Un camp calme efface le focus, régénère 10% des PV max par tour, et les unités mobiles errent jusqu'à 50% du rayon de camp. Une unité contrôlée n'effectue pas son déplacement ni son attaque. Le budget de pathfinding d'un monstre est de 500 ms.

Les monstres apparaissent sans équipe propriétaire. Quand ils infligent des dégâts, les attaques et effets sont enregistrés dans l'historique commun. Les récompenses d'équipe (XP, Ink, AP) vont à l'équipe du héros qui porte le dernier coup. Les buffs personnels vont au héros qui a porté ce coup. Un bonus d'AP du camp crédite le pool commun une seule fois et respecte son plafond.

Les membres originaux déclenchent leur récompense individuelle ou celle de camp. Les membres bonus temporaires de Thousand Notifications peuvent combattre et être tués, mais ne donnent aucune récompense et ne retardent pas la destruction/réapparition du camp. Le dernier membre original tué accorde une récompense de camp au plus une fois, programme le respawn et supprime les lettres bonus encore présentes.

## Rencontres

### Eternal Waiting · Moving On

Un bâtiment immobile, robuste et à portée magique. Ses coups rafraîchissent pendant 2 tours une réduction de 15% du mouvement et de la génération d'AC. Récompense de camp : 100 XP et 100 Ink. Son tueur obtient Moving On : après deux tours consécutifs sans attaque ni dégâts subis, +20% mouvement et génération d'AC; un événement de combat remet le compteur à zéro.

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
