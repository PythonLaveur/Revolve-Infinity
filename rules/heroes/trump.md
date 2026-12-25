# Trump — règles techniques spécifiques

Le kit et les coûts sont décrits dans [`stats/heroes/trump/gameplay.md`](../../stats/heroes/trump/gameplay.md). Cette page ne conserve que les exceptions de résolution propres à Trump.

## Placement automatique à travers The Great Tariff

Quand la frontière étend la portée d’attaque de Trump, le pathfinder recherche d’abord un point atteignable de l’autre côté, près de la limite extérieure de portée. Cette préférence s’applique même si Trump peut déjà attaquer depuis sa position actuelle. Si le point idéal est inaccessible, le système cherche le point atteignable le plus éloigné qui reste de l’autre côté; s’il n’en existe aucun, il reprend la recherche standard en portée. Les aigles utilisent le pathfinder commun sans cette préférence.

## Segments du mur

Chaque segment est une capsule destructible indépendante. Les segments issus d’un même tracé sont regroupés pour la décision de contournement ou d’attaque, mais gardent des PV, une destruction et une cible séparés. Le pathfinder applique la règle commune des obstacles destructibles décrite dans [mouvement et carte](../movement.md). Le rendu choisit l’asset d’orientation le plus proche puis corrige l’angle pour rester aligné sur la capsule de collision.

## Carte de réactivation

Hostile Takeover est une action temporaire possédée par l’équipe, et non une capacité qui exige Trump comme lanceur. Elle peut donc être lancée par une unité alliée après la mort de Trump. Une seule carte est créée pour chaque cible/squad marqué. Son icône devient celle de la cible. Le token lie la carte à la cible et empêche qu’une ancienne carte réactive une autre cible. Le retour reconstruit les membres manquants du squad, efface les effets, momentum, focus et liens d’invocation précédents, puis applique le stun standard de deux tours. Le choix des deux compétences s’ouvre immédiatement après le déploiement; une fois les choix faits, seules les deux cartes violettes correspondantes sont ajoutées à la main. Ces cartes sont défaussées dès que le dernier membre vivant du groupe racheté meurt. Le vol de statistiques déjà appliqué à Trump et ses aigles est permanent et ne s’annule pas à la mort de la cible.
