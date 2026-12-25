# Zarov — interactions techniques

Le kit et ses valeurs lisibles par les joueurs sont décrits dans [`stats/heroes/zarov/gameplay.md`](../../stats/heroes/zarov/gameplay.md). Cette page précise seulement les résolutions qui dépendent de règles partagées.

- La peur est un contrôle commun : elle efface le focus, empêche l’attaque, les compétences et le déplacement manuel, puis l’unité fuit la source de l’effet à son mouvement automatique. Elle ne s’applique pas aux bâtiments ni au dragon.
- La roquette mémorise une position au lancement. Si sa cible bouge ou meurt, l’impact ne poursuit pas la cible; la roquette de mort utilise la dernière position mémorisée.
- Les dégâts récurrents du crachat sont des effets `damage-over-time` et calculent chaque tick à partir des PV actuels de la cible. Ils passent par le résolveur partagé.
- Les bannières donnent leur bonus séparément : chaque bannière ne peut renforcer une unité qu’une fois. Une bannière activée continue à renforcer les alliés qui entrent ensuite dans son rayon. Le bonus demeure après leur sortie et est retiré avec la mort de Zarov.
- La masse de Zarov est recalculée à partir de ses PV maximum et de son armure effectifs. Les résolutions de collision et de poussée utilisent cette masse d’instance.
