# Warden — Milo

Milo est un héros terrestre de petite taille, de classe **DPS** et de sous-classe **Marksman**. Il alterne dégâts physiques et soins grâce aux ricochets de son pistolet à eau. Ses compétences créent des flaques qui renforcent son tir ou gênent les déplacements ennemis.

Cette fiche reprend la conception de `Milo.docx`, mise à jour le 7 septembre 2025. Les distances source en centimètres sont converties au format du jeu avec **1 cm = 14 unités d’arène**. Les paramètres du jeu restent définis dans la [fiche de statistiques de Warden](stats.js).

## Passif — Stand by me

Les soins de Milo restaurent également les dégâts psychologiques à hauteur de 25 % du montant du soin.

## Attaque de base — Pistolet à eau

**Coût** — 16 AC, 0 AP.

Milo tire sur un ennemi à portée de **140 unités** (10 cm) et lui inflige 120 % de son ATT en dégâts physiques. Le tir peut ensuite ricocher jusqu’à trois fois, en alternant entre alliés et ennemis, avec une portée de **70 unités** (5 cm) par ricochet. Chaque cible peut être touchée une seule fois. Un allié touché reçoit un soin de 75 % de l’ATT de Milo. Le tir gagne 20 % de portée lorsque Milo se trouve dans une flaque ou dans les eaux peu profondes de la rivière.

## Compétence 1 — Bombe à eau

**Coût** — 14 AC, 250 AP.

Milo lance une bombe à eau à portée de **112 unités** (8 cm). Elle retombe après deux tours, inflige 200 % de son ATT en dégâts physiques aux ennemis terrestres dans un rayon de **84 unités** (6 cm) et les repousse vers l’extérieur de la zone avec une force égale à 50 % de son ATT. Une flaque couvre la zone pendant six tours. Un ennemi repoussé dans la zone glisse et se retrouve immobilisé pendant deux tours.

## Compétence 2 — Plus jamais seul / Un pour tous

**Coût** — 0 AC, 200 AP, réactivation : 300.

Milo invoque un compagnon près d'un allié, ou auprès d'un allié déjà présent sur la carte, pendant 6 tours. Le compagnon donne une résistance psychologique égale à 200 % de l’APT de Milo pendant six tours dans un rayon de **980 unités** (70 cm) et suit l'allié le plus proche (il a un focus et une portée d'attaque virtuelle de **784 unités** (56 cm), même s'il n'attaque pas).

**Réactivation :** Milo invite jusqu’à quatre héros alliés dans un rayon de **168 unités** du compagnon ou de lui même à partager leur charge mentale. Chaque participant peut mettre en commun jusqu’à deux de ses effets négatifs, puis récupérer jusqu’à deux effets mis en commun. Au-delà de 80 % de ses PV max, un participant ne peut céder aucun effet. En dessous de 20 % de ses PV max, il ne peut en recevoir aucun.Le compagnon compte comme un héro.

## Compétence 3 — Papa !

**Coût** — 0 AC, 500 AP.

Milo appelle l’hydravion de son père, qui arrive après deux tours. Il arrose une zone rectangulaire verticale de **280 × 112 unités** (20 × 8 cm), centrée sur l’axe de Milo et commençant **84 unités** (6 cm) derrière lui. Les ennemis terrestres subissent 200 % de l’APT de Milo en dégâts physiques et un ralentissement de 40 % pendant deux tours. Les alliés reçoivent un soin de 200 % de son APT. Les soins et les dégâts augmentent de 50 % dans la bande centrale de **56 unités** (4 cm) de large. Toute la zone reste couverte de flaques pendant six tours.

## Terrain — Rivière

Milo peut marcher dans la rivière et la traverser sans contrainte de déplacement.

## Statistiques de référence de Milo

| Statistique              |           Valeur |
| ------------------------ | ---------------: |
| Coût de recréation       |              600 |
| Vie                      |               86 |
| Force                    |               18 |
| ATT                      |               16 |
| APT                      |               20 |
| MS                       |                4 |
| Vitesse d’action         |               15 |
| Stockage d’action        |               15 |
| Armure                   |               20 |
| Résistance psychologique |               60 |
| Portée d’attaque         | 14 unités (1 cm) |
| Taux critique            |                0 |
| Dégâts critiques         |                0 |
| Taille                   |           Petite |
