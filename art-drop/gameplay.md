# Minato — Surfeur de requin

**Classe** — Combattant  
**Sous-classe** — Coureur

## Lore

Autrefois surfeur insouciant, Minato vivait pour les vagues et pour sa petite amie. Lors de leurs sorties à la plage, elle s'amusait à lancer un canard en plastique au large pour le défier de le récupérer. Il lui avait promis qu'il reviendrait toujours.

Emporté par l'océan lors d'une tempête, Minato est mort. Cependant, lorsque sa petite amie chante pour l'appeler, l'océan lui redonne forme. Son corps est une manifestation partiellement translucide constituée d'eau, tandis que le requin qu'il chevauche est bien physique. Il porte une lettre d'amour et combat avec un grand requin-marteau en guise d'arme.

## Passif — SHAAARK SURFEEER

La première fois après chaque matérialisation que Minato se trouve à moins de 70 unités de la rivière, il gagne 50 % de MS pendant 4 tours.

Le passif ne peut se déclencher qu'une fois par matérialisation. Les valeurs de distance, de bonus et de durée sont provisoires. Aucun cri du joueur n'est requis.

il priorise les bâtiments, comme Hugo, et leur inflige 50% de dégâts bonus. c'est l'équivalent du hog rider en moisn cher.

## Attaque de base — Bim

**Coût** — 15 AC, 0 AP.

Cette attaque automatique de mêlée inflige des dégâts physiques égaux à 60 % de la Force de Minato. Elle inflige 200 % de ses dégâts aux bâtiments.

## Compétence 1 — Dur à cuire

**Coût** — 0 AC, 150 AP.

Pendant 2 tours, Minato augmente son armure et sa résistance mentale d'un pourcentage égal à 400 % de sa MS actuelle. Il réduit également de 50 % les dégâts qu'il subit des attaques à distance et des attaques aériennes. les 2 effets stackent.

## Compétence 2 — Promesse des flots

**Coût** — 200 / 200 AP

### Première activation — Lettre de promesse

Minato lance une lettre dans une direction choisie. Si elle touche un héros allié, celui-ci reçoit un petit bouclier d'un montant = 200% APT de Minato, dure 4 tours et débloque la seconde activation pendant 4 tours. La seconde activation est effectuée depuis la position de cet allié.

### Seconde activation — Réponse à la promesse

Le joueur choisit la direction et la vitesse initiale d'un projectile représentant un canard en plastique jaune, lancé depuis la position du héros allié ayant reçu la lettre.

- Le canard persiste dans l'arène et se déplace à chaque tour, comme une unité, contrairement aux projectiles d'attaque ordinaires qui effectuent leur trajet en un tour.
- Il rebondit sur les obstacles et les unités sans perdre de vitesse lors des collisions.
- Il n'est pas affecté par la rivière ni son courant.
- Sa vitesse diminue progressivement à chaque tour.
- il n'est pas ciblable directement et n'attire pas d'aggro, mais c'est un élément physique affecté par tout type de repoussement. il a une masse de 0.1

### Poursuite

Avant chaque phase de déplacement, tant que le canard est actif, le requin de Minato avance automatiquement d'une distance égale à 50% de MS de Minoto vers le canard. Ce déplacement ne consomme pas le budget de déplacement normal de Minato.

### Promesse tenue

Lorsque Minato se trouve à moins de 70 unités du canard, son requin bondit sur celui-ci. À l'arrivée, il provoque un splash aquatique qui inflige des dégâts physiques et repousse les ennemis proches. Le canard est récupéré et la poursuite prend fin.

Minato reçoit un bouclier identique à celui accordé à l'allié lors de la première activation, ainsi qu'un bonus de Force pendant 6 tours.

L'objectif est de doser la puissance de la passe : une passe rapide prolonge potentiellement le déplacement gratuit, tandis qu'une passe modérée facilite la récupération et l'obtention du bonus.

**Paramètres à définir** — Coûts, portée et vitesse de la lettre, durée de disponibilité de la réactivation, montant et durée du bouclier, plage de vitesses initiales du canard, décélération, distance de poursuite par phase, rayon et dégâts du splash, force du recul, bonus de Force. Préciser le traitement du canard immobilisé, des collisions simultanées, des obstacles pendant la poursuite et le moment exact des tests de récupération. Préciser également les cas de disparition de Minato ou de l'allié avant la réactivation.

## Compétence 3 — Ride my wave

**Coût** — 0 AC, 400 AP (valeur héritée, à réévaluer).

### Activation

Minato doit se trouver à moins de 140 unités de la rivière. Le joueur choisit un point de départ situé dans la rivière et à moins de 140 unités de Minato, puis une direction de propagation.

### Tsunami

Minato invoque un tsunami qui constitue une zone mobile de 126 unités de longueur et 98 unités de largeur. Il persiste pendant 8 tours et avance d'une distance fixe dans la direction choisie à chaque fin de tour.

Le tsunami n'affecte que les unités terrestres et Hovering.

### Impact

Lors de sa progression, le tsunami inflige des dégâts aux ennemis rencontrés sur son chemin et les repousse obliquement vers l'extérieur, à +45° ou -45° par rapport à sa direction de propagation, selon le côté de son axe central où ils se trouvent.

Les dégâts infligés aux bâtiments ennemis sont majorés.

### Transport

Les unités présentes sur le tsunami sont emportées par son déplacement, quelle que soit leur masse. Cela inclut les alliés, les ennemis trop lourds pour être complètement expulsés par la poussée et les unités déployées directement sur le tsunami.

Les unités présentes sur le tsunami acquièrent le statut Hovering tant qu'elles se trouvent dessus. Les unités alliées présentes sur le tsunami bénéficient également d'un léger bonus de MS.

## Statistiques de base

Valeurs reprises du gameplay publié, à synchroniser avec les feuilles de statistiques qui font autorité.

| Statistique        | Valeur |
| ------------------ | -----: |
| Coût de recréation |    600 |
| Vie                |    175 |
| Force              |     35 |
| ATT                |     17 |
| APT                |     12 |
| vitesse            |      6 |
| Vitesse d'action   |     15 |
| Armure             |     55 |
| Résistance magique |     20 |
| Zone de mêlée      |     28 |
| Taux critique      |      0 |
| Dégâts critiques   |      0 |
| Taille             |    1.3 |
| Agilité            |      0 |

Le tsunami est représenté par un sprite vu du dessus, sur fond transparent, orienté vers la droite par défaut, à faire pivoter selon sa direction de propagation.
