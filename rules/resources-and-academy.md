# Ressources et Académie

## Ink et AP

La configuration active donne 1200 Ink et 200 AP au départ. En début de tour, le joueur reçoit 100 de chaque ressource, jusqu'au plafond individuel de 2000. L'Ink sert à jouer les cartes de héros; les AP servent aux capacités, au contrôle de Hunting Strategy et à la défausse de cartes.

Ink est le nom utilisé à la fois dans l'interface et dans les données du jeu. Les coûts, gains et plafonds viennent de `GAME_PARAMS.economy`.

## Decks, mains et défausse

Les cartes de héros et de compétences ont deux decks indépendants. La main de héros est de 3 cartes; la main de compétences de 9 cartes. Les decks initiaux font normalement 7 héros et 21 compétences après sélection. Une carte jouée est retirée de la main, remplacée par la prochaine carte puis remise au fond de la pioche. Le deck n'est mélangé qu'à sa création. L'aperçu Next montre la carte au sommet de chaque deck.

Une action de défausse peut sélectionner jusqu'à trois compétences et coûte 100 AP ou 100 Ink si au moins une carte éligible est remplacée. Les cartes de héros ne peuvent pas être défaussées par cette action. Un achat de carte indisponible pour cause de ressource insuffisante ne change ni la main ni la pioche.

Une action temporaire de compétence peut être ajoutée directement à la main. Elle est affichée en violet, ne compte pas dans les 9 cartes ordinaires, n'appartient pas au deck et ne peut pas être défaussée. La jouer ou la laisser expirer la retire sans piocher ni recycler de carte. L'interface distingue les cartes jouables, la carte actuellement sélectionnée et les compétences marquées pour défausse.

## Hunting Strategy et XP

Hunting Strategy va de 0 à 2 par incréments de 0,5, commence à 1 et coûte 25 AP par incrément parcouru. Une demande est arrondie au pas permis puis bornée. Si les AP manquent, la stratégie ne change pas. À 0, les unités contrôlées perdent leur focus neutre et ignorent les camps et le dragon comme cibles. À 1, elles ne reçoivent pas de priorité spéciale. À 2, si une unité n'a pas déjà un focus neutre, le monstre neutre visible le plus proche ajusté par aggro peut remplacer son focus courant, même s'il s'agit d'une autre unité ennemie.

Les points d'expérience sont partagés par équipe, plafonnés à 2000, et gagnés par les objectifs neutres. Les buffs personnels de jungle restent attachés au héros qui a porté le coup fatal.

## Académie

L'Académie contient trois améliorations actuellement définies dans `academy/upgrades/` :

- **Arcane Conduit** : +10% APT et +5% mouvement au déploiement; passif qui ajoute une armure égale à l'APT effective.
- **Spell Piercer** : +10% APT et +30 points de pénétration magique en pourcentage.
- **Overcharge Core** : +10% APT au déploiement, puis passif multiplicatif de +15% APT après bonus additifs et effets temporaires.

Un achat fait passer le héros d'un niveau au suivant. Les coûts sont 600, 780, 960 et 1200 XP pour les niveaux 2 à 5. Chaque amélioration n'est achetable qu'une fois par héros; il faut que le héros soit dans le deck de l'équipe (en main ou dans la pioche). À niveau 5, aucun achat n'est possible. Un achat réussi retire l'XP et n'affecte que les prochains déploiements de ce héros.

Les bonus additifs des upgrades sont regroupés puis appliqués aux stats de base; les passifs dérivés lisent un instantané partagé des attributs avant application des passifs. Les bonus simultanés ne s'influencent donc pas entre eux. Les piles d'effets d'un même groupe ajoutent leurs écarts à 1; les groupes différents se multiplient. Les buffs de dragons affectent l'équipe et sont appliqués par-dessus la configuration de déploiement.
