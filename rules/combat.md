# Combat et effets

## Attaque de base

Chaque unité qui attaque automatiquement déclare un style d'attaque (`melee`, `ranged`, `none`), des types de cibles admissibles, un coût AC, un profil de dégâts et des coefficients de scaling. Cela comprend les bâtiments qui ont un profil d'attaque, y compris les tourelles et les bases. Le coût d'attaque est payé avant la résolution. Un attaquant ne frappe que si sa cible est vivante, admissible et à portée bord-à-bord. Les unités étourdies, projetées/airborne, enfouies et les drones qui utilisent leur déclencheur spécial ne passent pas par cette attaque générique.

`attackTypes` est l'unique liste des types de déplacement que l'attaque peut cibler (`ground` et/ou `air`), quel que soit son style. Une attaque de mêlée terrestre standard indique donc `['ground']`; elle peut aussi cibler une unité en hoovering, car celle-ci compte comme terrestre. Pour atteindre une cible aérienne, `attackTypes` doit inclure `air`. Cette vérification s'applique également aux monstres de jungle : leur type de déplacement défini dans leur fiche doit être conservé lors de leur création par un camp.

Une unité aérienne de mêlée qui attaque une cible terrestre passe en hoovering pendant deux tours. Elle devient alors une cible terrestre, ce qui permet aux unités terrestres de lui riposter.

Une fiche d'attaque peut imposer un coût d'énergie en plus de l'AC. La disponibilité est vérifiée avant le paiement de l'AC, puis l'énergie est consommée par le système commun avant les dégâts et les hooks de l'attaque. `targetGroup: 'heroes'` donne la priorité aux héros visibles : une unité abandonne un focus d'un autre type dès qu'un héros entre dans sa vision et cible les héros admissibles. Si aucun héros n'est visible, elle reprend les règles normales de sélection, y compris les autres types de cibles et Hunting Strategy. Cette priorité ne change ni `attackTypes` ni l'admissibilité physique d'une cible.

Les passifs peuvent réduire la précision d'une capacité en modifiant le paramètre de précision avant l'échantillonnage du bruit de visée. Plusieurs modificateurs se multiplient. Le même point bruité sert à l'aperçu et au lancement.

Une fiche `targetGroup: 'none'` décrit une action de base sans cible. Elle paie son AC, peut générer ou consommer de l'énergie via les fonctions partagées, puis appelle le hook `onBasicAttack`; elle ne requiert ni focus ni cible valide et ne crée pas d'animation de projectile ou de coup. Sa portée de stats peut toutefois servir au focus et au déplacement automatique. Une attaque de base peut aussi convertir son type de dégâts avec l'effet standard `basic-attack-damage-type`; `true` ignore armure et résistance. Le désarmement est un effet de contrôle négatif qui bloque les attaques de base, mais pas le déplacement, et sa durée suit la ténacité.

Confusion est un contrôle négatif générique. Elle bloque les ordres manuels et remplace le déplacement automatique par un point successif d'une trajectoire en huit autour de la position où l'effet a commencé. Le rayon des boucles vaut quatre fois le rayon de collision de l'unité. Le mouvement continue de respecter les contraintes physiques; il ne lance pas un pathfinding de contournement.

La peur est également un contrôle générique. Elle efface le focus, bloque les attaques, les compétences et les ordres de déplacement manuel, puis fait fuir l'unité de l'origine de l'effet pendant son mouvement automatique. Les cibles immunisées au contrôle et les bâtiments ne sont pas affectés.

Les attaques automatiques s'ordonnent par AC restant après le coût de l'attaque, du plus élevé au plus faible. Chaque acteur attaque au plus une fois par passe, puis une nouvelle passe est construite après les changements de PV, de focus et de disponibilité. L'ordre d'inscription des acteurs tranche les égalités. Les capacités et commandes manuelles ne sont pas ordonnées par cette file.

Les unités commencent leur tour sans focus avec leur AC initiale. Avec un focus valide, elles ajoutent leur génération d'AC à tout leur reliquat; aucun plafond égal au coût d'une attaque ne s'applique. Une incapacité dure remet l'AC à la valeur initiale. En fin de tour, une unité sans focus est également réinitialisée. Avant les effets de fin de tour, la résolution alterne attaque automatique, déplacement automatique, puis nouvelle attaque tant qu'un déplacement a eu lieu. Chaque acteur peut attaquer une fois par passe; les passes ordonnent les acteurs par AC restant après une attaque. Les tourelles et bases utilisent les mêmes règles et le même résolveur d'attaque que les autres unités; leurs attaques à distance utilisent le projectile commun. Les monstres de jungle partagent la file AC de l'équipe qu'ils attaquent. Le dragon garde une séquence séparée et frappe l'équipe qu'il cible à la fin du tour correspondant.

Au début du tour d'une équipe, l'AC des unités sans focus est réinitialisée avant leur déplacement automatique. Une unité contrôlée qui doit être réinitialisée suit la même règle. Le regain d'AC est accordé après la fin des déplacements automatiques aux unités actives qui ont alors un focus valide. Si une unité acquiert son focus pendant ce déplacement, le regain est proratisé selon le budget volontaire dépensé avant l'acquisition : `regain × (1 − budget dépensé avant focus / budget volontaire total)`. Un focus déjà acquis avant le mouvement donne le regain complet. Les poussées et déplacements dus au momentum ne comptent pas dans le budget dépensé avant focus. Une unité qui reste sans focus ne reçoit pas de regain et conserve son AC initiale.

Les projectiles des attaques à distance et des capacités se déplacent à 140 unités d'arène par seconde par défaut. Une fiche ou une capacité peut préciser une autre vitesse. Les dégâts et, pour une attaque de zone, l'explosion et ses dégâts sont résolus à l'arrivée du projectile. Les explosions de zone restent affichées 0,75 seconde par défaut; une capacité peut prévoir une durée explicite.

Certaines capacités peuvent créer des projectiles persistants dont le déplacement est résolu une fois par tour plutôt qu'à chaque frame visuelle. Leur fiche précise leur budget de déplacement et leur durée de vie; les projectiles qui touchent une cible sont retirés après le premier impact. Les règles d'éligibilité des cibles de la capacité s'appliquent à leur recherche comme à leurs collisions.

La résolution automatique de fin de tour se termine avant le début effectif du tour suivant. Si des animations d'attaque, impacts ou projectiles à résolution différée sont encore en cours, le changement de joueur attend leur fin; les projectiles explicitement persistants continuent d'exister sans bloquer la transition. Pendant cette attente, les commandes du joueur sont suspendues.

La zone visuelle d'une attaque de zone reste affichée 0,75 seconde par défaut. Le rendu peut utiliser un sprite propre à l'attaque; le sprite clarifie la zone d'impact mais ne change ni son rayon ni ses dégâts.

## Dégâts, résistances, boucliers et soins

La formule complète de résistance est `effective = max(0, resistance - flatPen) × (1 - clamp(percentPen, 0, 100)/100)`. Les dégâts non bruts valent `raw × 100 / (100 + effective)`. Les dégâts bruts contournent les résistances. Les attaques de zone calculent l'admissibilité de chaque cible autour de la zone d'impact; les profils peuvent définir des dégâts réduits sur les cibles secondaires.

Les boucliers absorbent les dégâts avant la santé. Un bouclier classique absorbe jusqu'à épuisement; certains boucliers à barres séparées peuvent perdre leurs excès sans les transférer aux PV. Les effets de dégâts différés soustraient une fraction du dégât immédiat et l'appliquent ensuite en ticks. Les dégâts différés ne déclenchent pas une nouvelle conversion de dégâts différés. Les soins augmentent les PV sans dépasser le maximum et toute guérison effective est enregistrée globalement.

Les modificateurs plats d'attribut d'un effet (`flatStatModifiers`) s'ajoutent aux attributs effectifs sans être convertis en pourcentage. Les hooks génériques `onHealingReceived` et `onBeneficialEffectApplied` sont envoyés après les résolutions communes ; les passifs n'ont pas à être raccordés un par un aux capacités qui soignent ou appliquent un buff.

Les attaques de base peuvent critiquer si le profil ne désactive pas les critiques. Les capacités ne critiquent pas par défaut. Les multiplicateurs de dégâts contre les bâtiments d'arène sont définis par capacité/attaque; les tourelles et bases ne prennent pas de saignement.

## Focus et cibles

La distance de cible est bord-à-bord. La priorité est triée par `distance / max(0.01, aggro)`, où l'aggro appartient à la cible. L'aggro ne modifie ni visibilité ni portée. Les héros peuvent déclarer `preferredTargetTag: any|building|units`. Si une cible préférée est visible, les cibles des autres catégories sont ignorées; lorsque la préférence n'est pas présente dans le champ de vision, le choix générique s'applique. Les soigneurs ciblent les alliés blessés plutôt que les ennemis.

Hunting Strategy ajoute un traitement des monstres neutres : à 0, le focus neutre est effacé; à 1, le choix générique s'applique; à 2, le monstre neutre visible le plus proche ajusté par aggro peut remplacer l'autre focus. Le dragon et les camps ont chacun leurs propres règles de sélection et de visibilité.

## Capacités et réactions

Le système commun valide phase de jeu, lanceur, coût, ciblage, portée, catégorie de cible et disponibilité avant la résolution et la dépense. Les capacités ciblées peuvent affecter unités, bâtiments de troupe, structures d'arène ou neutres selon leur configuration. Les directions et zones peuvent être choisies sans cible valide si le type de capacité l'autorise; le fait que la zone ne contienne aucune cible ne rend pas le ciblage invalide. Les zones persistantes s'instancient selon leur durée et leurs hooks avant leurs ticks de dégâts. Une capacité qui crée une zone en fin de tour doit donc la créer avant la vérification et l'application de son tick de ce tour.

Les hooks de héros reçoivent uniquement les événements liés au comportement du héros chargé. Les règles générales (dégâts, soins, effets, coûts et collisions) sont centralisées et enregistrées dans `CombatHistory`. Une réaction unique à un héros ne doit pas introduire une branche par héros dans le résolveur commun.

## Effets et contrôle

Les effets sont catégorisés `buff`, `debuff` ou `other`. Le système commun les applique aux unités mobiles, bâtiments invoqués et tours d'arène; les tours utilisent aussi leurs attributs effectifs pour la défense, la portée et la génération d'AC. Les champs d'effet d'une zone suivent leurs filtres d'équipe sur les tours comme sur les autres unités. La ténacité réduit seulement les effets négatifs; l'arrondi stochastique conserve la valeur moyenne. L'optimisme prolonge les buffs avec le même principe. Les effets contrôlent leur propre portée temporelle en tours ou en secondes.

À identifiant identique, `refreshOnly` renouvelle l'effet sans incrémenter les stacks. Les effets additifs ou les effets avec modificateurs de stats s'empilent selon leurs règles et `maxStacks`; autrement, l'entrée existante est actualisée. Pour un attribut donné, les stacks du même groupe additionnent les écarts à 1, puis les groupes distincts multiplient leurs multiplicateurs. Les icônes, libellés et catégories génériques proviennent du catalogue commun. Le rendu affiche l'icône et la durée restante; l'inspection donne les détails.

Les effets peuvent exposer des propriétés génériques comme `healingReceivedMultiplier` et `shieldReceivedMultiplier`. Les systèmes partagés les appliquent aux soins ou boucliers reçus d'un allié, sans réduire les effets de soi-même ou d'un ennemi.

Une action temporaire violette peut être liée à une ou plusieurs unités avec `expiresWithUnitId` ou `expiresWithUnitIds`. Dès que l'une de ces unités meurt, le système commun retire l'action de la main de son équipe. Les actions de groupe peuvent à la place utiliser `expiresWithGroupId` et rester disponibles jusqu'à la mort du dernier membre vivant du groupe.

L'effet de contrôle `root` bloque le déplacement volontaire et efface les waypoints en cours sans étourdir l'unité ni interrompre ses attaques. Les déplacements forcés restent résolus par les règles de collision. Un effet peut déclarer `controlImmunity`; tant qu'il est actif, le système d'effets refuse les contrôles hostiles (étourdissement, enracinement, silence, désarmement, confusion, charme et autres contrôles catalogués).

Les effets de soin peuvent déclarer `healingBypassFraction` sur la cible ou `healingOutputBypassFraction` sur la source. Le résolveur applique la fraction contournée sans la réduction de soins, puis applique la réduction aux soins restants. Les effets peuvent aussi fournir `energyGainMultiplier`; tous les gains d'énergie passent par le résolveur partagé et appliquent ces multiplicateurs.

Les unités peuvent avoir un effet `buff-amplification`. Lorsqu'un bonus temporaire positif est appliqué, le système commun amplifie sa valeur numérique (multiplicateurs, boucliers, défenses et bonus plats pris en charge); il ne prolonge pas sa durée et ne renforce pas les malus. Pour les modificateurs de statistiques déjà actifs, leur multiplicateur effectif tient compte de l'amplification courante de l'unité.

Un profil d'attaque de base peut déclarer `targetEffectPenetration` pour ajouter une pénétration proportionnelle calculée à partir des effets de la cible. Le profil indique le type d'effet, l'attribut, le bonus par pile ou par valeur numérique et un plafond. Le calcul se fait à chaque impact, y compris pour chaque victime secondaire d'un projectile; il ne modifie pas la pénétration persistante de l'attaquant. `onBasicAttackDamagePrepared` s'exécute juste avant la résolution des dégâts d'une victime et reçoit les dégâts pré-mitigation. `onUnitDeathHook` attaché à un effet source est déclenché une seule fois après la mort, avant le retrait de l'unité. Ces hooks génériques permettent les effets « à l'impact » et « à la mort » sans branche propre au héros dans le moteur.

Une capacité peut définir `buildingDamageMultiplier` pour déclarer ses dégâts finaux contre tous les bâtiments, qu'il s'agisse d'une structure d'arène ou d'un bâtiment invoqué. Cette valeur remplace le multiplicateur générique contre les structures pour cette capacité.

Les réductions d'armure en pourcentage se représentent par `armor-reduction-percent`. Plusieurs effets indépendants se multiplient sur l'armure effective, puis s'expirent selon leur durée individuelle. Les détails de l'invocatrice et de ses interactions entre passif, poupées et golem sont documentés dans [`stats/heroes/eli/gameplay.md`](../stats/heroes/eli/gameplay.md).

Les troupes terrestres ne traversent pas la rivière hors pont, les bâtiments d'arène et les bâtiments invoqués bloquent leur route et leur déplacement. Un bâtiment déclaré `mobileBuilding` compte comme bâtiment pour les cibles et les collisions fixes, mais peut planifier son propre déplacement. Les troupes mobiles peuvent être poussées. Le déplacement involontaire par collision conserve la commande; stun et knockback explicite interrompent le mouvement volontaire et les futurs canaux/charges. Les unités neutres peuvent être immunisées par leur statut; le dragon est immunisé aux effets, au contrôle et aux poussées.

Le momentum est un vecteur générique par unité. Une partie de ses déplacements réels alimente ce vecteur selon son taux de conversion; son amplitude décroît à chaque tour et reste sous un seuil maximum. Au début de chaque tour, le vecteur restant déplace l'unité dans sa direction, même si elle est étourdie; ce déplacement involontaire ne dépense pas le budget volontaire et ne génère pas de momentum. Les collisions et le terrain limitent toujours le déplacement. Le Bouclier Momentum de Rookie augmente temporairement le taux de conversion et vide le momentum partagé lorsqu'il se brise ou expire.

## Historique et chiffres de combat

La résolution générique affiche les dégâts physiques en rouge, magiques en bleu et bruts en doré; les soins apparaissent en vert avec un préfixe `+` et montent verticalement. Les dégâts absorbés par un bouclier portent une icône. Les nombres et barres de PV sont des présentations des mêmes événements globaux.

L'historique conserve les dégâts, réductions, soins, effets, déploiements et éliminations. Il expose le principal ennemi ayant blessé une unité, les attaques récentes reçues par les alliés à proximité et les totaux de match par entité. Les invocations sont enregistrées mais ne comptent pas comme héros draftés.

Les attaques automatiques peuvent déclarer `targetSelection: 'farthest-in-range'`; cette option ne change que le choix parmi les cibles actuellement à portée. Les dégâts psychologiques utilisent une jauge distincte et le résolveur partagé; leurs règles sont détaillées dans [Dégâts psychologiques](psychological-damage.md).
