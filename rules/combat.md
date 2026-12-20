# Combat et effets

## Attaque de base

Chaque troupe déclare un style d'attaque explicite (`melee`, `ranged`, `none`), des types de cibles admissibles, un coût AC, un profil de dégâts et des coefficients de scaling. Le coût d'attaque est payé avant la résolution. Un attaquant ne frappe que si sa cible est vivante, admissible et à portée bord-à-bord. Les unités étourdies, projetées/airborne, enfouies, les drones qui utilisent leur propre déclencheur et les bâtiments ordinaires ne passent pas par l'attaque automatique générique.

Une attaque de mêlée ne peut jamais cibler une unité aérienne, même si `attackTypes` contient `air`. Une exception doit déclarer explicitement `canTargetAir: true` dans la fiche de stats.

Les attaques automatiques s'ordonnent par AC restant après le coût de l'attaque, du plus élevé au plus faible. Chaque acteur attaque au plus une fois par passe, puis une nouvelle passe est construite après les changements de PV, de focus et de disponibilité. L'ordre d'inscription des acteurs tranche les égalités. Les capacités et commandes manuelles ne sont pas ordonnées par cette file.

Les tourelles et bases ont aussi de l'AC. Elles accumulent leur AC lorsqu'elles ont une cible valide, conservent au plus leur coût d'attaque en AC excédentaire, et lancent leur projectile dans la phase de fin de tour de leur équipe. Elles ne tirent pas au début du tour adverse. Leur focus est conservé tant qu'il reste valide; sinon, elles choisissent une cible visible admissible selon la distance ajustée par aggro. Les monstres de jungle partagent la file AC de l'équipe qu'ils attaquent. Le dragon garde une séquence séparée et frappe l'équipe qu'il cible à la fin du tour correspondant.

## Dégâts, résistances, boucliers et soins

La formule complète de résistance est `effective = max(0, resistance - flatPen) × (1 - clamp(percentPen, 0, 100)/100)`. Les dégâts non bruts valent `raw × 100 / (100 + effective)`. Les dégâts bruts contournent les résistances. Les attaques de zone calculent l'admissibilité de chaque cible autour de la zone d'impact; les profils peuvent définir des dégâts réduits sur les cibles secondaires.

Les boucliers absorbent les dégâts avant la santé. Un bouclier classique absorbe jusqu'à épuisement; certains boucliers à barres séparées peuvent perdre leurs excès sans les transférer aux PV. Les effets de dégâts différés soustraient une fraction du dégât immédiat et l'appliquent ensuite en ticks. Les dégâts différés ne déclenchent pas une nouvelle conversion de dégâts différés. Les soins augmentent les PV sans dépasser le maximum et toute guérison effective est enregistrée globalement.

Les attaques de base peuvent critiquer si le profil ne désactive pas les critiques. Les capacités ne critiquent pas par défaut. Les multiplicateurs de dégâts contre les bâtiments d'arène sont définis par capacité/attaque; les tourelles et bases ne prennent pas de saignement.

## Focus et cibles

La distance de cible est bord-à-bord. La priorité est triée par `distance / max(0.01, aggro)`, où l'aggro appartient à la cible. L'aggro ne modifie ni visibilité ni portée. Les héros peuvent déclarer `preferredTargetTag: any|building|units`. Si une cible préférée est visible, les cibles des autres catégories sont ignorées; lorsque la préférence n'est pas présente dans le champ de vision, le choix générique s'applique. Les soigneurs ciblent les alliés blessés plutôt que les ennemis.

Hunting Strategy ajoute un traitement des monstres neutres : à 0, le focus neutre est effacé; à 1, le choix générique s'applique; à 2, le monstre neutre visible le plus proche ajusté par aggro peut remplacer l'autre focus. Le dragon et les camps ont chacun leurs propres règles de sélection et de visibilité.

## Capacités et réactions

Le système commun valide phase de jeu, lanceur, coût, ciblage, portée, catégorie de cible et disponibilité avant la résolution et la dépense. Les capacités ciblées peuvent affecter unités, bâtiments de troupe, structures d'arène ou neutres selon leur configuration. Les directions et zones peuvent être choisies sans cible valide si le type de capacité l'autorise; le fait que la zone ne contienne aucune cible ne rend pas le ciblage invalide. Les zones persistantes s'instancient selon leur durée et leurs hooks avant leurs ticks de dégâts. Une capacité qui crée une zone en fin de tour doit donc la créer avant la vérification et l'application de son tick de ce tour.

Les hooks de héros reçoivent uniquement les événements liés au comportement du héros chargé. Les règles générales (dégâts, soins, effets, coûts et collisions) sont centralisées et enregistrées dans `CombatHistory`. Une réaction unique à un héros ne doit pas introduire une branche par héros dans le résolveur commun.

## Effets et contrôle

Les effets sont catégorisés `buff`, `debuff` ou `other`. La ténacité réduit seulement les effets négatifs; l'arrondi stochastique conserve la valeur moyenne. L'optimisme prolonge les buffs avec le même principe. Les effets contrôlent leur propre portée temporelle en tours ou en secondes.

À identifiant identique, `refreshOnly` renouvelle l'effet sans incrémenter les stacks. Les effets additifs ou les effets avec modificateurs de stats s'empilent selon leurs règles et `maxStacks`; autrement, l'entrée existante est actualisée. Pour un attribut donné, les stacks du même groupe additionnent les écarts à 1, puis les groupes distincts multiplient leurs multiplicateurs. Les icônes, libellés et catégories génériques proviennent du catalogue commun. Le rendu affiche l'icône et la durée restante; l'inspection donne les détails.

Les troupes terrestres ne traversent pas la rivière hors pont, les bâtiments d'arène et les bâtiments invoqués bloquent leur route et leur déplacement. Les troupes mobiles peuvent être poussées. Le déplacement involontaire par collision conserve la commande; stun et knockback explicite interrompent le mouvement volontaire et les futurs canaux/charges. Les unités neutres peuvent être immunisées par leur statut; le dragon est immunisé aux effets, au contrôle et aux poussées.

Le momentum est un vecteur générique par unité. Une partie de ses déplacements réels alimente ce vecteur selon son taux de conversion; son amplitude décroît à chaque tour et reste sous un seuil maximum. Au début de chaque tour, le vecteur restant déplace l'unité dans sa direction, même si elle est étourdie; ce déplacement involontaire ne dépense pas le budget volontaire et ne génère pas de momentum. Les collisions et le terrain limitent toujours le déplacement. Le Bouclier Momentum de Rookie augmente temporairement le taux de conversion et vide le momentum partagé lorsqu'il se brise ou expire.

## Historique et chiffres de combat

La résolution générique affiche les dégâts physiques en rouge, magiques en bleu et bruts en doré; les soins apparaissent en vert avec un préfixe `+` et montent verticalement. Les dégâts absorbés par un bouclier portent une icône. Les nombres et barres de PV sont des présentations des mêmes événements globaux.

L'historique conserve les dégâts, réductions, soins, effets, déploiements et éliminations. Il expose le principal ennemi ayant blessé une unité, les attaques récentes reçues par les alliés à proximité et les totaux de match par entité. Les invocations sont enregistrées mais ne comptent pas comme héros draftés.
