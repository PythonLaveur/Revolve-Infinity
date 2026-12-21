# Susan

Susan est une combattante de mêlée qui adapte son arme à trois passions : le baseball, le violon et la voie du samouraï. Elle accumule de l’énergie en affrontant de nouveaux adversaires, puis peut bondir sur une cible ou révéler sa forme géante.

## Passif — Voie du multiculturalisme

La première fois qu’un ennemi distinct l’attaque, même si les dégâts sont absorbés par un bouclier, Susan gagne 10 points d’énergie. Le gain est pondéré par le poids d’effet de l’attaquant : héros et dragons 1, grands sbires 0,4, petits sbires 0,2. Chaque point d’énergie augmente de 1 % les résistances de base de Susan. Le bonus suit les règles communes d’énergie : maximum 100, puis perte de 10 points par tour après deux tours sans génération.

## Attaque de base — Attaque passionnée

Chaque attaque coûte 11 AC et inflige des dégâts physiques de mêlée égaux à 115 % de la Force. Susan frappe avec son arme actuelle; son corps ne tourne pas. L’arme affichée change avec sa passion. Chaque coup applique une marque de cette passion pendant quatre tours; un nouveau coup de la même passion renouvelle sa durée et ajoute une marque.

- **Base-balleuse — Batte étoilée :** à quatre marques, aveugle la cible pendant deux tours et consomme les marques.
- **Violoniste — Violon :** à quatre marques, réduit la cible au silence pendant deux tours et consomme les marques.
- **Samouraï — Katana :** à quatre marques, applique un saignement standard de six tours dont l’intensité vaut 50 % de la Force effective de Susan, puis consomme les marques.

## Compétence 1 — Nouvelle passion

**Coût : 3 AC, 0 AP.** Retire les marques de Susan présentes sur les ennemis et passe à la passion suivante dans l’ordre baseball, violon, samouraï, puis baseball. L’arme visible change immédiatement.

## Compétence 2 — Bond

**Coût : 18 AC, 200 AP.** Bond est une compétence à ciblage de zone. Susan choisit un point à 84 unités; la portée peut atteindre 168 si une unité valide près du point se trouve dans la portée d’une tourelle alliée. Le point doit se trouver à 42 unités au plus d’une autre unité valide. Susan saute en ligne droite par-dessus toutes les unités sur sa trajectoire; les bâtiments et contraintes de terrain continuent de bloquer le saut. Elle ne peut pas lancer Bond si un ennemi est déjà dans sa portée d’attaque. Elle tient une pagaie pendant le saut. À l’atterrissage, les unités qui occupent la zone sont repoussées selon les règles de déploiement. L’unité valide la plus proche du point est la cible : si elle est ennemie, elle subit 110 % de l’ATT en dégâts physiques et un étourdissement d’un tour; si elle est alliée, elle ne subit aucun dégât.

## Compétence 3 — Éveil génique

**Coût : 0 AC, 500 AP. Durée : 10 tours.** Susan devient géante (taille ×2,5), gagne 30 % de Force et double le bonus de résistances accordé par son énergie. Trois petits origamis flottent autour d’elle. À la fin de chacun de ses tours, ils frappent ensemble l’ennemi visible le plus proche à 140 unités : 75 % de l’APT au total en dégâts magiques, puis 25 % de ralentissement pendant quatre tours. Les ralentissements successifs renouvellent la durée sans s’empiler.

## Statistiques initiales

Susan prend le chevalier niveau 9 de Clash Royale comme référence défensive : environ 1 460 PV, soit une cible de 292 PV effectifs après conversion au ratio du jeu. Elle a 172 PV bruts et 70 d’armure / résistance magique, soit environ 292 PV effectifs avec la formule du jeu. Elle privilégie ainsi les résistances sans devenir une unité à très gros total de PV. Son profil explicite dans [stats.js](stats.js) comprend aussi Force 26,5, ATT 28, APT 10, portée 34, vue 170, mouvement 32, taille 1, masse 1,2 et coût 700 Ink. Son attaque de base inflige environ 30 dégâts bruts et coûte 11 AC, soit environ 27 dégâts par 10 AC, proche des 27,8 DPS convertis du chevalier.

## Présentation et animation

La batte, le violon ou le katana est rendu à côté du sprite selon la passion. Son attaque joue un coup d’arme dirigé sur la cible, dans l’esprit d’un coup d’épée de chevalier; elle ne tournoie pas. La pagaie remplace temporairement l’arme pendant Bond. Pendant Éveil génique, les origamis orbitent visuellement autour de Susan et volent vers la cible quand leur attaque de fin de tour se résout.
