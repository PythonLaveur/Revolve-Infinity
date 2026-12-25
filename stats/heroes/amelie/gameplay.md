# Amélie — Touriste aigrie

## Identité

- **Classe :** Tank
- **Sous-classe :** Battle tank / Gardien
- **Spécialités :** Peel, régénération, protection collective, isolation, anti-assassin.
- **Dégâts psychologiques :** Opprobre.

Amélie est un tank de mêlée spécialisé dans la protection des alliés vulnérables et la neutralisation de leurs agresseurs. Sa régénération naturelle lui permet de sacrifier ses propres PV pour protéger ses alliés et de prendre l'avantage lors des combats prolongés.

Elle excelle dans les duels contre les assassins, dont elle retourne les statistiques offensives contre eux. Elle reste cependant vulnérable au kiting et aux effets de réduction des soins.

## Statistiques de base

| Statistique        | Valeur |
| ------------------ | -----: |
| Coût en Ink        |    800 |
| PV                 |    349 |
| Force              |     16 |
| ATK                |     15 |
| APT                |     39 |
| Mouvement          |     70 |
| Vitesse d'action   |     15 |
| Stockage d'action  |      6 |
| Armure             |     25 |
| Résistance magique |     50 |
| Portée d'attaque   |     21 |

Les statistiques et coefficients numériques devront être reportés dans les feuilles de statistiques et d'aptitudes correspondantes, qui constituent la source de vérité numérique.

## Passif — Humeur indomptable

Amélie régénère 3 % de ses PV maximum par tour global.

Chaque fois qu'Amélie inflige des dégâts physiques, magiques ou bruts, elle inflige également des dégâts d'Opprobre égaux à 50 % des dégâts effectivement infligés après réduction.

Les dégâts d'Opprobre ne déclenchent pas cette conversion.

à chaque fois qu'un burst d'opprobre a lieu sur un ennemi, elle regen 5% de ses pv max.

## Attaque de base — Rafale de baffes

- **Coût :** 8 AC.
- **Portée :** 21 unités.
- **Dégâts :** 100 % de l'ATK, physiques.

Chaque attaque bénéficie d'une pénétration d'armure supplémentaire égale à 100 % de la pénétration d'armure de la cible avant toute réduction de pénétration sur la cible.

Cette pénétration supplémentaire est propre à l'attaque et ne modifie pas les statistiques permanentes d'Amélie ou de sa cible.

Chaque attaque applique une marque Baffe à la cible pendant 4 tours globaux. L'application d'une nouvelle marque rafraîchit la durée de l'ensemble des marques Baffe présentes sur cette cible.

À la quatrième marque :

- Toutes les marques Baffe sont consommées.
- La cible subit des dégâts physiques supplémentaires égaux à 200 % de l'ATK d'Amélie.
- Ces dégâts bénéficient également de la pénétration d'armure supplémentaire.
- La cible est repoussée avec une force égale à 30 % de la Force d'Amélie.
- Amélie se rue immédiatement dans la même direction, sur la distance effectivement parcourue par la cible, afin de maintenir le contact.

Les dégâts supplémentaires bénéficient normalement de la conversion en Opprobre du passif.

## Compétence 1 — Selfie solidaire

- **Coût :** 8 AC et 100 AP.
- **Portée :** 70 unités.
- **Durée :** 6 tours globaux.
- **Ciblage :** un autre héros allié.

Amélie attire le héros allié ciblé vers elle avec une force égale à 50 % de sa Force, mais la cible s'arrête prématurément si elle rentre en contect avec Amélie. Si c'est pas assez pour créer le contact Amélie se rue jusqu'à la cible.
Elle sacrifie ensuite 12 % de ses PV maximum pour lui conférer un bouclier égal à 200 % des PV effectivement sacrifiés pendant 4 tours.

### Participation collective

Puis un menu ouvre avec la liste de tous les héros allié en jeu. chaque héro peut participer au selfie en sacrifiant chacun 6 % de leurs propres PV maximum et en payant la moitié du coût de selfie solidaire pour renforcer le bouclier de 200% des pv sacrifiés.

Amélie et le bénéficiaire du bouclier ne comptent pas parmi les participants supplémentaires.

Chaque héros ne peut participer qu'une fois par activation. les squads participent en tant que squad : une participation unique par squad et le sacrifice s'applique à tous les membres vivants.

### Régénération partagée

Tant que lee bouclier est en place, le bénéficiaire reçoit également la composante régénération du passif Humeur indomptable.

Cette régénération dépend des PV maximum d'Amélie et non de ceux du bénéficiaire.

Le bénéficiaire ne reçoit pas la conversion des dégâts en Opprobre.

## Compétence 2 — Prends-t'en à quelqu'un de ta taille !

- **Coût :** 7 AC et 300 AP.
- **Portée de base :** 70 unités.
- **Ciblage :** un héros ennemi.
- **Dégâts de base :** 200 % de la Force d'Amélie, physiques. bénéficie de la pénétration de la cible comme le base attack.
- **Force de repoussement de base :** 100 % de la Force d'Amélie.

Amélie se rue sur un héros ennemi, lui assène un violent coup et l'emporte dans la direction de sa charge. Le lancement ne dépend pas de la présence d'un chemin praticable jusqu'à la cible : le dash suit la ligne directe et s'arrête au premier obstacle fixe rencontré. Si elle atteint sa cible, le repoussement s'arrête de même au premier obstacle qui bloque la cible.

Amélie accompagne l'ennemi pendant son déplacement forcé afin de rester au contact de celui-ci.

Cette compétence permet d'extraire un agresseur d'un combat collectif pour engager un duel contre lui.

### Circonstances aggravantes

Si la cible a des héros alliés dans un rayon de 56 unités, la compétence bénéficie d'un bonus dépendant du rapport de Force entre l'agresseur et sa victime.

Le coefficient de bonus B est calculé ainsi :

`B = min(2, sqrt(Force_agresseur pré_réduction par l'effet opprobre / Force_victime))`

Les valeurs de Force utilisées sont celles avant réduction.

Si plusieurs héros alliés ont été agressés pendant cette période, retenir celui qui possède la Force la plus faible.

Le coefficient multiplicateur final est égal à `1 + B`.

Ce multiplicateur s'applique à :

- La portée de la compétence.
- Ses dégâts physiques.
- Sa force de repoussement.

Le bonus est plafonné à +200 %.

Pendant son approche, Amélie traverse toutes les unités sans les pousser ni être bloquée par elles; seule la cible désignée reçoit le coup. Les obstacles fixes et le terrain arrêtent le dash. Au contact, Amélie et la cible redeviennent physiques. La poussée de la cible peut donc être réduite ou arrêtée par les obstacles fixes et les unités qui la bloquent, et Amélie suit le déplacement réellement résolu.

## Compétence 3 — Vous êtes filmés !

- **Coût :** 8 AC et 400 AP.
- **Durée :** 12 tours globaux.
- **Portée de la caméra :** 140 unités.
- **Angle du secteur filmé :** 60°.
- **Rotation :** 60° dans le sens horaire par tour propre.

Amélie sort son smartphone et filme les agresseurs autour d'elle.

### État d'enregistrement

Pendant toute la durée de la compétence :

- Amélie est désarmée et ne peut pas effectuer d'attaques de base.
- Sa régénération passive personnelle est doublée.
- Son focus est supprimé.
- Elle ne peut pas acquérir automatiquement de nouveau focus.
- Aucun déplacement automatique vers une cible n'est effectué.
- Le joueur dispose d'un contrôle manuel total de ses déplacements.
- Ses autres compétences restent utilisables.

À la fin de l'effet, Amélie retrouve son comportement normal.

### Rotation de la caméra

La caméra couvre un secteur de 60° centré sur Amélie.

Son orientation initiale est déterminée lors de l'activation de la compétence.

À la fin de chaque tour global, une prise de vue est effectuée dans le secteur actif, puis celui-ci pivote de 60° dans le sens horaire.

L'orientation de la caméra est indépendante de la direction de déplacement d'Amélie.

Le joueur est ainsi encouragé à tourner manuellement autour de ses adversaires pour les maintenir dans le secteur filmé à chaque prise de vue.

### Prises de vue

Chaque ennemi présent dans le secteur actif au moment de la prise de vue :

- Subit des dégâts bruts égaux à 50 % de l'APT d'Amélie.
- Reçoit une marque Preuve.
  les unité allié et Amélie reçoivent impénétrable pendant 2 tours.

### Preuves

Lorsqu'un ennemi accumule 3 marques Preuve :

- Les 3 marques sont consommées.
- L'ennemi est étourdi pendant 2 tours globaux.

Toutes les marques Preuve restantes disparaissent à la fin de la compétence.

### Impénétrable

Cet effet réduit de 50 % l'efficacité des pénétrations d'armure et de résistance magique adverses à son encontre.

## Dégâts psychologiques — Opprobre

L'Opprobre est un type de dégâts psychologiques représentant la honte, le discrédit et la perte progressive de contenance d'une unité exposée à la condamnation publique.

Les dégâts d'Opprobre ne sont pas directement soustraits aux PV de la cible. Ils alimentent une jauge psychologique indépendante.

chaque % de remplissage réduit l'ATK, l'APT de 0.25% et la force de 0.35% par unité adverse dans un rayon de 112. (effet réduit pour les sbires). ne peut pas descendre en dessous de 10% de la valeur d'origine.

### Burst psychologique — Humiliation publique

Lorsque la jauge atteint 100 % de sa capacité, la cible subit immédiatement :

- Des dégâts magiques égaux à 20 % de ses PV maximum.
- L'effet Humiliation publique pendant 4 tours globaux.

Pendant Humiliation publique :

- Les malus maximaux sont maintenus.
- Réduit les pééntration fixes de 150% (donc ça va dans les négatifs).
- La jauge d'Opprobre est vidée
- Les nouveaux dégâts d'Opprobre peut realimenter la jauge sans augmenter pour l'instant le malus. les nouveau burst pendant la durée inflige les dégâts en pv max de nouveau et raffraichi la durée de l'humiliation.

Les dégâts du burst psychologique ne déclenchent pas la conversion du passif d'Amélie.

L'Opprobre constitue une mécanique générique du jeu et peut être utilisé par d'autres héros.
