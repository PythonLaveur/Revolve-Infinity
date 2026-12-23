# Medhi, le Secouriste Passionné

**Classe :** Support

**Sous-classe :** Soigneur

**Type :** héros terrestre, petite taille

Cette fiche transpose le concept et les compétences de la fiche du jeu de société. Les stats autres que les distances sont conservées à la même valeur. Les distances sont converties de centimètres en unités d’arène (1 cm = 14 unités, 2 cm = 1 case). La vitesse de mouvement s’applique au tour propre de Medhi, qui revient une fois tous les deux tours globaux. Les règles d’objets ne sont pas reprises.

## Références de la fiche d’origine

| Statistique              |                 Valeur d’origine |
| ------------------------ | -------------------------------: |
| Coût en Ink              |                              300 |
| Vie                      |                               55 |
| Force                    |                               15 |
| ATT                      |                               10 |
| APT                      |                               12 |
| Mouvement                | 70 unités par tour propre (5 cm) |
| Vitesse d’action         |                               15 |
| Stockage d’action        |                               10 |
| Armure                   |                               10 |
| Résistance magique       |                               20 |
| Portée d'attaque (mêlée) |               21 unités (1,5 cm) |
| Taux critique            |                                0 |
| Dégâts critiques         |                                0 |

## Attaque de base — Pansement

Medhi soigne l’allié ciblé de **60 % de sa Force en PV**. L’attaque est automatique et de mêlée. Elle coûte **10 AC** et **0 AP**.

## Compétence 1 — Tranquillisant

Medhi effectue un dash directionnel de **70 unités**. Il traverse les troupes sans les pousser ni être bloqué par elles, mais s’arrête au premier obstacle fixe rencontré, notamment un bâtiment ou la rive. L’indicateur de visée montre la portée maximale correspondante; le joueur peut viser au-delà sans erreur, car seule la direction est retenue. Le premier ennemi terrestre touché reçoit un tranquillisant qui réduit sa Force de **30 % pendant 4 tours**. Coût : **5 AC**, **100 AP**.

## Compétence 2 — Vanne

Le cast affiche brièvement un smiley jaune autour de Medhi pour indiquer la zone. Medhi applique l’effet **Rire** à tous les héros alliés dans un rayon de **98 unités (7 cm, 3,5 cases)** autour de lui pendant **4 tours**. Il consomme tous les effets **T’as la réf ?** portés par les héros alliés dans ce rayon et récupère **10 % de ses PV maximum par effet consommé**.

Si au moins **3 effets** sont consommés, une aura de bonne humeur de rayon **98 unités (7 cm, 3,5 cases)** apparaît autour de Medhi. Le grand smiley jaune semi-transparent fourni reste visible autour de lui pendant toute la durée de l’aura, soit 4 tours. Elle réduit de **60 % de l’APT** les dégâts avant mitigation reçus par les héros affectés par Rire ; cette réduction est doublée contre les dégâts sur la durée.

Pendant Rire, le héros récupère **40 % d’énergie en plus** et **40 % des soins reçus contournent les effets de réduction des soins**. Les soins venant de Medhi en contournent **80 %**. À la fin des 4 tours, Rire devient **T’as la réf ?** pour **4 tours**. Les deux effets affichent leur icône au-dessus du sprite et dans le panneau d'effets.

Coût : **0 AC**, **150 AP**.

## Compétence 3 — Tout feu tout flamme

Medhi choisit une zone finale de rayon **42 unités (3 cm, 1,5 case)**, à portée **112 unités (8 cm, 4 cases)** et avec une précision d’origine de **0,25**. L’ambulance démarre pendant **1 seconde**; on voit Medhi embarquer le sbire le plus proche à **21 unités** ou moins. Elle rejoint ensuite le point choisi en zigzaguant à une vitesse moyenne de **56 unités par seconde**.

L’ambulance mesure **84 unités de long sur 42 de large**. Pendant le trajet, les ennemis terrestres touchés dans un couloir de largeur **56 unités (4 cm, 2 cases)** subissent **160 % de l’APT en dégâts physiques**. À l’impact, tous les ennemis dans la zone finale, terrestres ou aériens, ainsi que Medhi, subissent ces mêmes dégâts. L’ambulance accidentée reste ensuite **1 tour** comme obstacle physique destructible avec une hitbox capsule de **84 × 42 unités**, une masse de **4** et **150 % des PV maximum de Medhi**. Elle ne peut pas être prise pour cible directement, mais les dégâts de zone des deux équipes peuvent l’endommager.

Après l’impact, Medhi se relie à une unité à portée (réactivation pour selectionner la cible, peut selectionner un ennemi) **56 unités (4 cm, 2 cases)** par transfert sanguin pendant **8 tours**. La cible récupère **10 % de ses PV maximum par tour** et Medhi bénéficie de **50 % de réduction des dégâts**. Si au moins un ennemi a été touché dans la zone finale, les soins du transfert augmentent de **30 %**. Le lien est interrompu si Medhi et sa cible s’éloignent de plus de **84 unités (6 cm, 3 cases)**.

Medhi peut emporter avec lui un sbire allié ou ennemi présent dans sa portée d’attaque de mêlée de **21 unités (1,5 cm)** ; ce sbire subit les mêmes dégâts que Medhi lors de l’impact. Si la cible du transfert est ennemie, elle inflige **20 % de dégâts en moins** pendant la durée du lien.

Coût : **12 AC**, **250 AP**.

## Passifs

### Secours

Medhi gagne **40 % de vitesse de déplacement supplémentaire** lorsqu’il se dirige vers un héros allié dont les PV sont sous **50 %**. Ce bonus augmente de **2 % par point de pourcentage de bonus de soin**.

### À toute allure

L’efficacité des soins de Medhi augmente d’un pourcentage égal à :

`10 × bonus de vitesse de Medhi + 6 × bonus de vitesse de la cible + 3 × bonus de régénération d’AC de la cible`

Les bonus de vitesse et de régénération sont exprimés comme des variations relatives (0,20 signifie +20 %). Chaque point de pourcentage de bonus de soin augmente ensuite le bonus de vitesse de Secours de 2 points de pourcentage.
