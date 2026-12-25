# Zvenko — Le raton de la résistance

## Identité

Zvenko est un héros bâtiment terrestre immobile. Il contrôle le terrain avec son Javelin, puis transforme les graines plantées sur les ennemis vaincus en tournesols et en carcasses. Ses compétences convertissent ces carcasses en blindage allié et préparent une escadrille de drones FPV.

## Attaque de base — Javelin

Zvenko tire un javelot physique sur une cible terrestre. Les graines présentes sur la cible augmentent sa pénétration d’armure, jusqu’à son plafond indiqué dans sa fiche de statistiques.

## Passif — Graines de la liberté

Les dégâts avant réduction de ses attaques et des impacts de drones plantent des graines. À la mort d’un ennemi marqué, les graines entières font pousser autant de tournesols individuels; leur fraction reste comptée jusqu’à une mort ultérieure. Les tournesols rapportent de l’Ink à leur équipe, persistent après la mort de Zvenko et sont piétinés par les ennemis terrestres.

Une unité terrestre marquée laisse aussi une carcasse à sa mort. Les carcasses sont des obstacles destructibles. Les bâtiments, unités aériennes, tournesols, drones et autres carcasses n’en créent pas.

## Compétence 1 — Hymne patriotique

Les alliés proches d’au moins un tournesol reçoivent temporairement de la pénétration d’armure. Leurs attaques de base plantent des graines. L’effet est accordé au lancement et reste actif même si l’allié quitte le champ de tournesols. Une nouvelle activation rafraîchit l’effet au lieu de le cumuler.

## Compétence 2 — Tracteur du peuple

Zvenko consomme toutes les carcasses alliées à sa portée actuelle. Chaque carcasse explose et blesse les ennemis terrestres voisins, puis un tracteur transporte sa réserve d’armure vers le premier héros allié qu’il croise; Zvenko reçoit le blindage si aucun autre héros n’est croisé et qu’il est encore vivant.

Le blindage livré comprend une part temporaire et une part permanente. La partie permanente reste acquise jusqu’à la fin du match, y compris après la mort et le redéploiement du héros.

## Compétence 3 — Ligne de barbelée

Zvenko mobilise jusqu’à huit drones FPV, un au lancement puis un à chacun de ses tours suivants. Les drones orbitent à courte portée et restent ciblables. Chaque autre héros allié peut donner une fois 10 AC pour faire envoyer un drone amélioré; le donateur perd temporairement de l’ATK.

Quand les huit drones sont réunis, une action violette permet de désigner une unité ennemie terrestre proche. Les drones partent à sa poursuite et explosent au contact. Leur dégât dépend de leur ATK et des PV actuels de la cible. Ils plantent des graines à l’impact. Les drones déjà lancés continuent après la mort de Zvenko; une mobilisation non lancée est perdue à sa mort.

## Valeurs

Les coûts, ratios, portées, durées et attributs de Zvenko sont définis dans [`stats.js`](stats.js) et les fiches d’aptitudes de [`abilities/`](abilities/). Les cas de résolution détaillés sont dans [`rules/heroes/zvenko.md`](../../../rules/heroes/zvenko.md).
