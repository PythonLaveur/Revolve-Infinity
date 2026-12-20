# David Lisnard

David est un combattant de mêlée qui fend les rangs ennemis à la tronçonneuse. Il accumule de l’énergie lorsqu’il subit des attaques ou des effets hostiles, puis la dépense pour renforcer sa prochaine action. Son kit récompense les affrontements prolongés et les engagements au milieu de plusieurs ennemis.

## Attaque de base — Découpe de la paperasse

David effectue un balayage circulaire complet avec sa tronçonneuse. Il inflige des dégâts physiques aux ennemis dans sa zone de mêlée. Chaque cible touchée lui rend de l’énergie; le gain est réduit contre les sbires.

À partir de 50 énergie, sa prochaine attaque de base consomme toute son énergie et réduit l’armure des cibles touchées. La réduction est fixe, dépend de sa Force et augmente avec l’énergie consommée. Elle persiste tant que la cible reste en jeu.

## Passif — Nouvelle énergie

David gagne de l’énergie quand il subit des dégâts et quand il reçoit un effet hostile. Ces déclenchements sont indépendants : une attaque qui lui inflige des dégâts et applique un effet hostile lui donne l’énergie des deux événements. Une même source infligeant plusieurs instances du même type pendant une seule attaque ne répète pas artificiellement le déclenchement. La contribution de chaque source et de chaque cible touchée utilise le poids d’effet commun : un héros ou le dragon vaut 1, un grand sbire 0,4 et un petit sbire 0,2.

Une source qu’il n’a pas reçue pendant les huit derniers tours lui donne trois fois l’énergie normale. Une source est définie par l’unité ennemie et son attaque de base ou sa compétence : recevoir de nouveau cette même action avant la fin des huit tours ne donne que le gain normal. Son énergie est plafonnée. Quand il lance une attaque de base ou une compétence avec au moins 50 énergie, cette action consomme toute l’énergie au début de sa résolution et applique son effet renforcé. L’énergie gagnée ensuite pendant l’action est conservée.

## Compétence 1 — Court-circuit administratif

David fonce dans la direction visée, traverse les troupes sans les pousser ni être bloqué par elles, et inflige des dégâts physiques aux ennemis qu’il croise. Le terrain et les structures fixes restent bloquants. À la fin de la charge, le solveur de déploiement repousse les unités impliquées pour dégager le chevauchement d’arrivée. Chaque ennemi touché lui donne de l’énergie, avec un gain réduit contre les sbires.

Avec au moins 50 énergie au lancement, il la consomme entièrement et peut relancer la compétence. La portée et les dégâts de cette seconde charge augmentent avec l’énergie consommée lors de la première.

## Compétence 2 — Voici le coupable

David désigne un ennemi, le réduit au silence pendant quatre tours et le marque. À l’expiration de la marque, celle-ci inflige des dégâts magiques correspondant à une part des dégâts que David a lui-même infligés à cette cible depuis l’application de la marque.

Avec au moins 50 énergie au lancement, David la consomme entièrement. Tant que la marque est active, si la cible passe sous le seuil de vie indiqué par les stats, les alliés sont libérés des effets de contrôle encore actifs que cette cible leur a appliqués. Le seuil augmente avec l’énergie consommée.

## Compétence 3 — Il se passe quelque chose

David dépense une part de sa vie maximale. Pendant douze tours, il réduit chaque instance de dégâts reçue d’une quantité fixe calculée depuis sa Force et génère davantage d’énergie. Après quatre tours, il se transforme pour les huit tours restants : sa taille double et il gagne de la vie actuelle, de la vie maximale et de la Force en fonction de l’énergie gagnée pendant les quatre premiers tours. À la fin de la transformation, sa taille et ses stats reviennent à leur valeur normale; toute vie au-dessus de son maximum normal est perdue.

Avec au moins 50 énergie au lancement, David la consomme entièrement. L’énergie dépensée augmente la réduction fixe de dégâts et les bonus de vie et de Force de la transformation.

## Source des valeurs

Les PV et dégâts de base prennent la Valkyrie niveau 9 comme repère : David a 90 % de ses PV effectifs et ses dégâts par coup sont convertis sur l’échelle du jeu. Sa portée de mêlée reprend l’équivalent de 1,2 case. Son coût de déploiement est de 700 Ink. Les autres coefficients, coûts et durées sont définis dans les feuilles de stats du dossier `stats/heroes/david_lisnard/`. Le comportement est implémenté dans `heroes/david_lisnard/`; l’équilibrage peut être ajusté depuis les feuilles de stats sans modifier la logique. Le splash art et les icônes sont intégrés dans `assets/heroes/`.
