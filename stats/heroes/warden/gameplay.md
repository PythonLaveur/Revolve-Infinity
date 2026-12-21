# Warden — Milo

Milo est un héros terrestre de petite taille, de classe **DPS** et de sous-classe **Marksman**. Il alterne dégâts physiques et soins grâce aux ricochets de son pistolet à eau. Ses compétences créent des flaques qui renforcent son tir ou gênent les déplacements ennemis.

Cette fiche reprend la conception de `Milo.docx`, mise à jour le 7 septembre 2025. Les valeurs et les portées ci-dessous sont celles du document source. Les paramètres du jeu restent définis dans la [fiche de statistiques de Warden](stats.js).

## Passif — Stand by me

Les soins de Milo restaurent également les dégâts psychiques à hauteur de 25 % du montant du soin.

## Attaque de base — Pistolet à eau

**Coût** — 16 AC, 0 AP.

Milo tire sur un ennemi à portée 10 et lui inflige 120 % de son ATT en dégâts physiques. Le tir peut ensuite ricocher jusqu’à trois fois, en alternant entre alliés et ennemis, avec une portée de 5 par ricochet. Chaque cible peut être touchée une seule fois. Un allié touché reçoit un soin de 75 % de l’ATT de Milo. Le tir gagne 20 % de portée lorsque Milo se trouve dans une flaque ou dans les eaux peu profondes de la rivière.

## Compétence 1 — Bombe à eau

**Coût** — 14 AC, 250 AP.

Milo lance une bombe à eau à portée 8. Elle retombe après deux tours, inflige 200 % de son ATT en dégâts physiques aux ennemis terrestres dans un rayon de 6 et les repousse vers l’extérieur de la zone avec une force égale à 50 % de son ATT. Une flaque couvre la zone pendant six tours. Un ennemi repoussé dans la zone glisse et se retrouve immobilisé pendant deux tours.

## Compétence 2 — Partage de charge

**Coût** — 0 AC, 400 AP.

Milo invite jusqu’à quatre héros alliés dans un rayon de 8 à partager leur charge mentale. Chaque participant peut mettre en commun jusqu’à deux de ses effets négatifs, puis récupérer jusqu’à deux effets mis en commun. Au-delà de 80 % de ses PV max, un participant ne peut céder aucun effet. En dessous de 20 % de ses PV max, il ne peut en recevoir aucun. Tous les participants gagnent ensuite une résistance psychique égale à 200 % de l’APT de Milo pendant six tours.

## Compétence 3 — Papa !

**Coût** — 0 AC, 500 AP.

Milo appelle l’hydravion de son père, qui arrive après deux tours. Il arrose une zone rectangulaire verticale de 20 × 8, centrée sur l’axe de Milo et commençant 6 cm derrière lui. Les ennemis terrestres subissent 200 % de l’APT de Milo en dégâts physiques et un ralentissement de 40 % pendant deux tours. Les alliés reçoivent un soin de 200 % de son APT. Les soins et les dégâts augmentent de 50 % dans la bande centrale de 4 cm de large. Toute la zone reste couverte de flaques pendant six tours.

## Statistiques de référence de Milo

| Statistique | Valeur |
| --- | ---: |
| Coût de recréation | 600 |
| Vie | 86 |
| Force | 18 |
| ATT | 16 |
| APT | 20 |
| MS | 4 |
| Vitesse d’action | 15 |
| Stockage d’action | 15 |
| Armure | 20 |
| Résistance psychique | 60 |
| Zone de mêlée | 1 |
| Taux critique | 0 |
| Dégâts critiques | 0 |
| Taille | Petite |
| Nombre d’effets continus | 1 |
