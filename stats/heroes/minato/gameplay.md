# Minato — Surfeur de requin

**Rôle :** combattant de mêlée et coureur qui exploite les abords de la rivière.

Minato est une manifestation de l’océan montée sur un requin physique. Une lettre et un canard en plastique prolongent son histoire et ses déplacements.

## Passif — SHAAARK SURFEEER

Après chaque déploiement, son premier passage près de la rivière lui donne temporairement de la vitesse. Il préfère les bâtiments et leur inflige davantage de dégâts.

## Attaque de base — Bim

Une attaque physique de mêlée qui convertit une part de sa Force en dégâts. Minato ne cible que les unités terrestres.

## Compétence 1 — Dur à cuire

Minato renforce son armure et sa résistance magique en fonction de sa vitesse actuelle. Pendant la même durée, il subit moins de dégâts des attaques à distance et des attaques aériennes.

## Compétence 2 — Promesse des flots

Minato lance une lettre dans une direction. Si elle touche un héros allié, elle le protège et rend disponible une réactivation depuis sa position. La réactivation lance un canard dont le joueur règle la direction et la vitesse initiale. Il persiste entre les tours, rebondit sur les unités et obstacles, et ralentit progressivement. Il n’est pas ciblable directement.

Pendant que le canard voyage, Minato le poursuit gratuitement avant le déplacement volontaire. Lorsqu’il le rejoint, il bondit jusqu’à lui, blesse et repousse les ennemis proches, puis reçoit une protection et un bonus de Force.

## Compétence 3 — Ride my wave

Le ciblage se fait en deux temps. Au premier clic, l’aperçu met en évidence l’intersection entre la rivière et le cercle de portée de 140 unités autour de Minato : seul un point dans cette intersection peut servir de départ. Après ce clic, l’aperçu montre le couloir suivi par la vague selon la direction du curseur. La vague se déplace visuellement entre ses positions successives, avec de l’écume et des gouttes animées sur ses côtés. Elle inflige des dégâts, repousse les ennemis en diagonale, transporte les unités terrestres et en état Hovering indépendamment de leur masse; les unités alliées transportées gagnent de la vitesse.

Les paramètres numériques de Minato et de ses capacités sont définis dans `stats.js` et `abilities/`, qui constituent la source de vérité d’équilibrage.
