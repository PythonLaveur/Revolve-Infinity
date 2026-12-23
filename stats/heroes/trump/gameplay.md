# Donald Trump

## Identité et rôle

Trump est un héros aérien de mêlée orienté harcèlement et économie. Son déploiement fait apparaître deux aigles alliés, grands sbires aériens de mêlée. La prévisualisation montre Trump à l’avant et les aigles derrière lui en triangle équilatéral; la distance entre les centres de chaque paire est de 42 unités. Ils restent liés à Trump pour les mécaniques de son kit.

## Passif — Too Big to Fail

Trump et ses aigles gagnent un multiplicateur de régénération d’AC égal à `1 + min(0,30, 0,002 × énergie actuelle de Trump)`. La valeur est relue depuis l’énergie courante; elle s’applique donc aux unités déjà déployées.

Quand Trump devrait mourir, il transfère sa position et ses PV actuels à un aigle allié encore vivant situé à 168 unités ou moins. L’aigle transféré est retiré; Trump reste le même héros contrôlable et gagne 20 énergie. Le transfert peut se produire une seconde fois si l’autre aigle est admissible. Sans aigle admissible, Trump meurt normalement.

## Compétence 1 — The Great Tariff

Coût : 250 AP. Trump place une ligne par deux clics; chacun des deux points doit être à 150 unités ou moins de Trump. La ligne reste active pendant 8 tours de jeu et apparaît comme une barrière lumineuse bicolore avec des balises à ses extrémités.

Chaque attaque de base alliée qui franchit la ligne retire 3 Énergie à la cible. Si l’attaquant peut gagner de l’Énergie, il reçoit la quantité retirée; les aigles donnent cette énergie à Trump. Si l’attaquant ne peut pas en gagner, la cible perd tout de même l’Énergie sans transfert. Chaque attaque de base ennemie qui franchit la ligne retire jusqu’à 20 Ink à l’équipe de l’attaquant, sans faire passer son solde sous zéro.

Quand Trump attaque une cible ennemie située de l’autre côté de la ligne, son attaque gagne 70 unités de portée et devient une attaque à distance. Elle ne lui applique donc pas le hoovering des attaques de mêlée aériennes. Les aigles gardent leur portée et leur style d’attaque normaux.

## Compétence 2 — Build the Wall

Coût : 100 AP plus 25 AP par segment construit, et 10 AC, payés après validation du deuxième clic. Le sort demande deux clics. Un cercle de rayon 300 autour de Trump indique les emplacements admissibles pendant les deux clics. La longueur entre les points est arrondie au multiple de 56 le plus proche, avec un segment minimum. Le mur comprend un segment par tranche de 56 unités; chaque segment mesure 56 par 14 et possède ses propres PV, égaux à 300 % des PV max de Trump plus 700 % de son APT effectif. Il dure 12 tours. Le maximum est limité par la longueur maximale possible entre deux points de portée, soit 11 segments.

Chaque segment est un obstacle fixe destructible. Il bloque les unités terrestres ennemies, mais pas les alliés de Trump ni les unités aériennes. Les troupes le contournent si le détour est plus court que quatre budgets de mouvement; si le détour atteint au moins quatre budgets, elles prennent le segment bloquant pour cible et l’attaquent. Les segments de mur de même tracé sont contournés ou attaqués comme un seul obstacle, mais restent des cibles destructibles distinctes.

Chaque image d’orientation est découpée pour représenter une seule travée. Le jeu choisit l’image horizontale, verticale, +45° ou −45° la plus proche, puis corrige son angle résiduel pour que le rendu reste aligné avec la capsule de collision de 56 par 14 unités.

## Compétence 3 — Everyone Has a Price

Coût : 25 % du coût Ink de la cible, payé en AP. À portée de 168, Trump peut cibler un héros, un sbire directement déployé depuis une carte ou le dragon neutre. Il ne peut pas cibler les invocations secondaires ni les autres monstres de jungle. La carte affiche « 25% Ink » puisque le coût AP exact dépend de la cible.

La première activation vole 10 % de la Force, vitesse de déplacement, APT, ATT, armure, résistance magique, taille, masse, regain d'AC, PV actuels et PV max de la cible. Ces valeurs sont retirées à la cible et ajoutées définitivement à Trump et à ses aigles vivants; les bonus restent acquis même si la cible meurt. L'effet de marque porte l'icône de cette compétence. Pour le dragon, les PV actuels et max retirés sont appliqués à la barre de PV de l'équipe ciblée. Si un squad est ciblé, le coût de sa carte est payé une fois, et le vol ainsi que la marque s'appliquent à chaque membre vivant. La marque dure 20 tours.

### Réactivation — Hostile Takeover

Quand la dernière unité vivante marquée du squad meurt, une carte violette temporaire apparaît pendant six tours. Elle coûte 40 % du coût Ink de la carte cible/squad, payé en AP, et peut être jouée même si Trump est mort. Une seule carte est créée pour chaque cible/squad marqué. En la jouant, le squad complet est redéployé, y compris les membres morts avant la première activation, à 75 % des PV max, ATT, APT et Force de base; les effets, contrôles et momentum précédents sont effacés, puis les unités subissent 2 tours de stun. Elles sont indépendantes de Trump.

Le choix des compétences s’ouvre immédiatement dans une fenêtre après le redéploiement; sélectionner deux des trois compétences crée ensuite deux cartes violettes distinctes. Elles coûtent 25 % d’AP en moins et ne consomment pas de pioche. Le dragon neutre coûte fictivement 800 Ink : 200 AP à la première activation puis 320 AP à la réactivation. Il revient sans son bouclier et propose trois compétences non réduites : bouclier de 40 % de ses PV max pendant 10 tours (400 AP), souffle de zone de rayon 42 et portée 170 (200 AP), ou buff équivalent à quatre stacks élémentaires pour les alliés à portée pendant 12 tours (300 AP).

## Référence technique

Les valeurs de balance sont dans `stats.js` et les fiches de compétence voisines. Les comportements sont dans `heroes/trump/`; les règles partagées (dégâts, ciblage, collision, cheminement, énergie et actions temporaires) restent dans les systèmes génériques décrits sous `rules/` et `docs/`.
