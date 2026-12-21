# Amélie

**Classe :** Tank

**Sous-classe :** Gardien

**Type :** héroïne terrestre, taille moyenne

**Mise à jour de la fiche source :** 12 septembre 2025

Cette fiche remplace le kit placeholder de Scout par le concept d’Amélie. Les distances de la fiche du jeu de société sont en centimètres : 1 cm vaut 14 unités d’arène et 2 cm vaut une case de 28 unités. Sa vitesse de 5 cm vaut **70 unités par tour propre** ; elle se déplace à son tour, une fois tous les deux tours globaux. Les autres stats et coûts sont conservés sans conversion. Les règles d’objets ne sont pas reprises.

## Références de stats

| Statistique | Valeur transposée |
| --- | ---: |
| Coût en Ink | 800 |
| Vie | 349 |
| Force | 16 |
| ATK | 15 |
| APT | 39 |
| Mouvement | 70 unités par tour propre (5 cm) |
| Vitesse d’action | 15 |
| Stockage d’action | 6 |
| Armure | 25 |
| Résistance magique | 50 |
| Portée d’attaque de mêlée | 21 unités (1,5 cm, 0,75 case) |
| Taux critique | 0 |
| Dégâts critiques | 0 |
| Taille | Moyenne |

La fiche source indique une réaction « Base + objets », sans valeur de base distincte. La composante liée aux objets n’est pas transposée ; aucune mécanique de réaction spécifique n’est décrite ici.

## Formes

Amélie possède deux formes : **influenceuse** (aussi appelée « protectrice » dans la description du passif) et **irritée**. Elle commence en forme influenceuse et change automatiquement de forme tous les **10 tours**. Certaines compétences changent aussi sa forme immédiatement. Les effets propres à chaque forme sont décrits avec les compétences et passifs concernés.

## Attaque de base — Photo gâchette / Rafale de baffes

L’attaque coûte **8 AC**, **0 AP**. Son effet dépend de la forme d’Amélie.

### Forme influenceuse — Photo gâchette

Amélie prend une photo dans la direction de la cible. Sa fenêtre de visée couvre **60°** et se décale de **60°** après chaque photo. À son déploiement, elle est orientée vers le camp ennemi.

La photo inflige **50 % de l’ATK en dégâts magiques** dans un arc de **30°**, de rayon **98 unités (7 cm, 3,5 cases)**, et applique une marque **Éblouissement** pendant **4 tours**. Chaque marque rafraîchit la durée des marques précédentes. La cinquième marque consomme toutes les marques et étourdit la cible pendant **2 tours**.

### Forme irritée — Rafale de baffes

Amélie donne une baffe de mêlée à la cible, infligeant **70 % de l’ATK en dégâts physiques**. Elle gagne de la pénétration d’armure égale à **100 % de la pénétration d’armure fixe de la cible, avant réduction**, pour cette attaque. Elle applique une marque **Baffe** pendant **4 tours** ; chaque nouvelle marque rafraîchit les précédentes.

À la troisième marque, Amélie consomme toutes les marques, inflige **140 % de l’ATK en dégâts physiques supplémentaires**, repousse la cible avec une force égale à **30 % de sa Force**, puis dash vers elle sur cette même distance.

## Compétence 1 — Selfie / Lynchage

Coût : **8 AC**, **100 AP**.

### Forme influenceuse — Selfie

Amélie gagne un bouclier égal à **12 % de ses PV maximum pendant 4 tours**. Elle peut attirer un héros allié situé dans un rayon de **70 unités (5 cm, 2,5 cases)** avec une force égale à **50 % de sa Force**. Si l’allié arrive dans sa portée d’attaque de mêlée, Amélie prend un selfie avec lui : elle sacrifie **12 % de ses PV maximum** et lui donne le même bouclier.

À ce moment, chaque héros allié peut aussi choisir de prendre un selfie une fois : il paie **5 % de ses PV maximum** et reçoit un bouclier égal à **6 % des PV maximum d’Amélie**. Chaque selfie allié augmente de **25 %** le montant des boucliers liés à cette séquence de selfies.

### Forme irritée — Lynchage

Amélie attire un héros ennemi situé dans un rayon de **70 unités (5 cm, 2,5 cases)** avec une force égale à **50 % de sa Force**. Si elle le tire dans sa portée d’attaque de mêlée, elle sacrifie **8 % de ses PV maximum** et lui inflige des dégâts magiques égaux à **150 % du montant sacrifié**.

À ce moment, chaque héros allié peut payer **6 % de ses PV maximum** pour infliger à cette même cible des dégâts magiques égaux à **6 % des PV maximum d’Amélie** et lui voler **5 énergie**.

## Compétence 2 — Pas touche ! / Reprends-toi !

Coût : **7 AC**, **300 AP**. L’effet et le changement de forme dépendent de la forme actuelle d’Amélie.

### Forme influenceuse — Pas touche !

Amélie passe en forme irritée et dash vers un héros ennemi. À l’arrivée, elle lui inflige **200 % de sa Force en dégâts physiques** et **20 % de son APT en dégâts magiques d’indignation**. Elle l’entraîne avec elle avec une force égale à **20 % de sa Force**. Portée : **70 unités (5 cm, 2,5 cases)**.

Si un héros allié se trouve dans la portée d’attaque de mêlée de l’ennemi ciblé, la portée, les dégâts et le repoussement sont augmentés d’un bonus `100 % × clamp(√(Force de l’ennemi avant réduction / Force de l’allié), 0, 2)`. Amélie vole **25 % de la Force** de cet allié pendant **6 tours** et lui accorde **Impénétrable** pendant cette durée.

### Forme irritée — Reprends-toi !

Amélie passe en forme influenceuse et repousse un héros allié vers son propre côté de l’arène avec une force égale à **75 % de sa Force**, sur une distance maximale de **140 unités (10 cm, 5 cases)**. La cible doit être dans la portée d’attaque de mêlée d’Amélie. Elle devient immunisée aux effets qui réduisent son regain d’AC ou la ralentissent et reçoit **Balance ton lourd** pendant **6 tours**.

## Compétence 3 — Vous êtes filmés !

Première activation : **5 AC**, **200 AP**. Réactivation : **10 AC**, **500 AP**.

Amélie choisit une zone de rayon **4 cm + 5 % de son APT**, à portée **168 unités (12 cm, 6 cases)**. Elle filme et canalise pendant **4 tours**, tout en réduisant les dégâts reçus de **50 %**. Les compétences ennemies qui prennent effet dans la zone sont enregistrées. L’enregistrement est conservé pendant un maximum de **14 tours**.

Amélie peut réactiver la compétence pour rejouer l’enregistrement dans une zone de même rayon pendant **4 tours**. Les effets enregistrés sont rejoués comme des compétences alliées, avec la même orientation et limités à la zone choisie ; leurs dégâts valent **40 % des dégâts d’origine**.

- **Pendant la canalisation en forme influenceuse**, les alliés dans la zone filmée gagnent **Impénétrable**.
- **Pendant la canalisation en forme irritée**, les dégâts appliquent **Balance ton lourd**, mais seulement si Amélie est toujours en forme irritée pendant la canalisation.

## Passifs

### Balance ton lourd

Quand Amélie inflige des dégâts, elle inflige aussi des dégâts magiques d’indignation égaux à **50 % des dégâts après réduction**.

Chaque **1 % de remplissage** réduit la Force de **0,5 % par ennemi** dans un rayon de **70 unités (5 cm, 2,5 cases)** ; l’effet est réduit contre les sbires. Quand le montant dépasse les PV actuels d’une cible, celle-ci est **retirée du jeu**, avec tous ses effets persistants. Amélie récupère alors **0,5 % du coût d’invocation** de la cible pour chaque **1 % de ses PV restants**.

### Humeur instable

La forme influenceuse accorde **Impénétrable**. En forme irritée, Amélie perd **100 % de sa résistance magique**, gagne **50 % de Force** et **50 % d’ATK**, et active **Balance ton lourd**.

### Impénétrable

Les effets de pénétration d’armure ou de pénétration magique appliqués aux alliés dans un rayon de **70 unités (5 cm, 2,5 cases)**, ou lancés par des ennemis dans un rayon de **42 unités (3 cm, 1,5 case)**, sont **50 % moins efficaces**.

## Précisions à confirmer

- La fiche emploie « influenceuse » et « protectrice » pour la même forme ; cette fiche les traite comme un seul état.
- Le rayon de Vous êtes filmés ! est indiqué comme `4 + 5 % APT`, sans unité explicite pour la contribution de l’APT. Seuls les 4 cm de base sont convertis en 56 unités ; la contribution de l’APT reste dans sa formule source.
- Le fonctionnement du « remplissage » de Balance ton lourd et la valeur de Force qu’il réduit ne sont pas détaillés davantage dans la fiche source.
- La source mentionne « Norma » comme celle qui sacrifie ses PV dans le selfie de forme influenceuse ; le texte est transposé à Amélie, héroïne de la fiche.
- La fiche ne précise pas si les durées de tour sont des tours propres ou des tours globaux ; les durées sont donc reprises en tours sans les convertir.
