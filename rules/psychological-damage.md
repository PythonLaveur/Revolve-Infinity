# Dégâts psychologiques

Les dégâts psychologiques constituent une jauge séparée des PV. Chaque type psychologique possède une jauge distincte sur chaque unité affectée. Les dégâts ajoutés ne retirent pas de PV; seuls les effets propres au type peuvent infliger des dégâts de santé. Une jauge ne décroît pas avec le temps. Seuls les effets qui déclarent explicitement soigner ce type peuvent la réduire.

La fiche du type définit son seuil, ses effets progressifs et son débordement. Quand la jauge atteint son seuil, le système déclenche le débordement, remet la jauge à zéro et applique l'effet de contrôle défini par ce type. La jauge et son maximum sont consultables sur l'unité et dans les détails de l'effet. Le contrôle utilise les règles génériques de durée et de ténacité.

Le type **Passion** applique des dégâts magiques progressifs selon la jauge et réduit la résistance magique de la cible. Son seuil provoque des dégâts magiques, un effet visuel de débordement Passion et un charme. Les deux effets restent visibles en parallèle pendant la durée du charme; l’icône du charme est générique et s’applique aussi aux charmes provenant d’autres sources. Pendant le charme, Passion continue à agir à sa valeur maximale; la jauge peut se remplir et déclencher de nouveaux débordements. Ces paramètres sont définis dans `stats/psychological_damage/passion.js`.

Les boucliers peuvent déclarer `shieldDamageTypes: ['psychological']` afin d'absorber une jauge psychologique avant son application. Les conversions de dégâts magiques en dégâts psychologiques utilisent `applyPsychologicalDamage` dans le système de résolution partagé; les dégâts causés par un effet psychologique doivent passer `skipPsychologicalConversion` pour éviter une récursion.

Le charme psychologique ralentit le déplacement, fait avancer la victime vers la source et bloque ses dépenses/gains d'AC, attaques et capacités. La victime n'est pas étourdie : elle peut se déplacer selon son budget et les contraintes normales du terrain.
