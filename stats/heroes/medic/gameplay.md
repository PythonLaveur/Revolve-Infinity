# La grande Fleur

**Type :** héroïne bâtiment terrestre, immobile

**Durée de vie :** 40 tours

**Mise à jour de la fiche source :** 8 mai 2023

Cette fiche remplace le kit placeholder de Medic par celui de La grande Fleur. Les distances source sont en centimètres : 1 cm vaut 14 unités d’arène et 2 cm vaut une case de 28 unités. Sa vitesse est nulle. Les autres stats et coûts sont conservés sans conversion. Les règles d’objets ne sont pas reprises.

## Références de stats

| Statistique               |                   Valeur transposée |
| ------------------------- | ----------------------------------: |
| Coût en Ink               |                                1000 |
| Vie                       |                                 194 |
| Force                     |                                  10 |
| ATK                       |                                  10 |
| APT                       |                                  30 |
| Mouvement                 |                                   0 |
| Vitesse d’action          |                                  15 |
| Stockage d’action         |                                   5 |
| Armure                    |                                  50 |
| Résistance magique        |                                  50 |
| Portée d’attaque de mêlée | 0 (pas d’attaque de mêlée indiquée) |
| Taux critique             |                                   0 |
| Dégâts critiques          |                                   0 |
| Taille                    |                             56 x 56 |

La fiche indique une réaction « Base + objets », sans valeur de base distincte. La composante liée aux objets n’est pas transposée. Le bâtiment est immobile et dure **40 tours**.

## Actions listées dans la fiche source

### Arc-en-ciel Radieux — faisceau canalisé

Coût indiqué : **0 AC**, **0 AP**. La grande Fleur canalise un rayon sur une cible à portée **196 unités (14 cm, 7 cases)**. Le rayon inflige **10 % de l’APT en dégâts magiques** et réduit le regain d’AC et la vitesse de déplacement de la cible de **1,5 % par point de regain d’AC et par tour**. Ces réductions peuvent atteindre **90 %** et prennent fin immédiatement si la canalisation est interrompue.

Si la cible a déjà atteint la réduction maximale, La grande Fleur gagne **1,5 énergie par point de regain d’AC de la cible et par tour**.

### Spray coloré

Coût : **5 AC**, **100 AP**. La grande Fleur tire un spray de pollen dans la direction choisie, à portée **280 unités (20 cm, 10 cases)**, avec une précision de **0,25**. Le spray désoriente et rend confus la première cible rencontrée qui n’est pas déjà affectée par l’un ou l’autre de ces effets. Les effets sont magiques et durent **4 tours**.

### Surcharge prismique

Coût : **15 AC**, **200 AP**. À portée **84 unités (6 cm, 3 cases)**, le grand prisme consomme toute l’énergie de La grande Fleur et tire un rayon concentré sur la cible. Il inflige des dégâts bruts selon la formule source :

`(5 + 0,4 par énergie consommée + 16 par effet de contrôle infligé par La grande Fleur + 4 par autre effet de contrôle) % × (PV maximum de la cible + 400 % APT)`

Après l’impact, la cible est purgée de ses effets de contrôle. Les dégâts sont bruts et ne sont donc pas mitigés par l’armure ou la résistance magique.

## Passif — Radiance aveuglante

Les attaques ciblées contre les unités alliées alignées avec La grande Fleur perdent **(20 + 0,3 par énergie) % de portée**.

## Précisions à confirmer

- La fiche classe Arc-en-ciel Radieux parmi les compétences, mais ne décrit pas d’attaque de base séparée. Son coût nul et son rayon canalisé pourraient correspondre à l’attaque principale ; son emplacement dans le système actuel reste à confirmer.
- La réduction d’AC et de vitesse d’Arc-en-ciel Radieux est donnée comme **1,5 % par point de regain d’AC**, sans préciser explicitement si le calcul est réappliqué chaque tour ou cumulé jusqu’au plafond.
- La fiche ne précise pas si les dégâts de 10 % APT d’Arc-en-ciel Radieux sont infligés une fois au début du rayon ou à chaque tour de canalisation.
- Le camp des cibles valides d’Arc-en-ciel Radieux et de Spray coloré n’est pas précisé explicitement dans la fiche source.
- Dans la formule de Surcharge prismique, les coefficients **0,4**, **16** et **4** sont rapportés respectivement à l’énergie consommée, aux contrôles infligés par La grande Fleur et aux autres contrôles. La fiche ne précise pas davantage l’ordre d’arrondi.
- La fiche ne précise pas comment vérifier l’alignement requis par Radiance aveuglante, ni si la réduction de portée se cumule avec plusieurs sources.
- La taille `6 × 6` est gardée telle quelle, car la fiche ne nomme pas son unité.
