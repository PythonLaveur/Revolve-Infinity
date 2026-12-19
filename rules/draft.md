# Draft des héros

La pool est créée depuis le catalogue de héros dans `stats/heroes/`. Le mode draft suit cet ordre configuré dans `stats/constants/global.js` :

1. Red bannit 1 héros.
2. Blue bannit 2 héros.
3. Red bannit 1 héros.
4. Blue choisit 1 héros.
5. Red choisit 2 héros.
6. Blue choisit 2 héros.
7. Red choisit 2 héros.
8. Blue choisit 2 héros.
9. Red choisit 2 héros.
10. Blue choisit 2 héros.
11. Red choisit 1 héros.

Chaque choix ou ban a 15 secondes. Si le délai expire, le premier élément disponible dans l'ordre de la pool est automatiquement choisi/banni. Toute sélection invalide ou déjà retirée de la pool est refusée sans avancer le tour. Un ban retire le héros aux deux joueurs. Chaque héros choisi ne peut être repris par l'autre équipe.

Un pick ajoute une carte de héros à la pioche de héros et toutes les cartes de compétences de ce héros à la pioche de compétences. Il n'y a pas de phase de deckbuilding. Les cartes des deux joueurs sont mélangées lors de la préparation du match, puis chaque main est remplie.

Chaque équipe choisit sept héros. Au début du match, elle a trois héros et neuf compétences en main. Les aperçus révèlent la prochaine carte de chaque pioche. Les cartes jouées sont recyclées au fond après le remplacement. Défausser des cartes ne concerne que les compétences : coût 100 AP ou 100 Ink, maximum trois cartes par action.

Le mode All Random utilise le même catalogue et choisit 14 héros distincts après mélange, sept par équipe; il saute la phase de draft. L'ordre des bans/picks, la taille d'équipe, les tailles de main et le délai sont des données de configuration, pas des nombres dupliqués dans l'interface.
